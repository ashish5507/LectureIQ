"""
LectureIQ — Emphasis Detector
Pure Python implementation that analyzes transcript segments to identify
content the professor emphasized. Uses four signals: repetition, pace drops,
definition markers, and lecture boundary weighting.

No LLM is used — this is entirely algorithmic.
"""

import re
from collections import Counter, defaultdict
from typing import List, Dict


DEFINITION_MARKERS = [
    "is defined as",
    "means that",
    "in other words",
    "to summarize",
    "the key point is",
    "importantly",
    "remember that",
    "this is crucial",
    "this is important",
    "pay attention to",
    "note that",
    "keep in mind",
    "the takeaway",
    "essentially",
    "fundamentally",
    "in summary",
    "to recap",
    "the main idea",
    "what this means is",
    "the bottom line",
]


def detect_emphasis(transcript: List[Dict]) -> List[Dict]:
    """
    Analyze a transcript to detect segments the professor emphasized.
    
    Uses four signals:
    1. Repetition: Key phrases repeated within a 120-second window
    2. Pace drop: Segments where words-per-second drops below 0.6x average
    3. Definition markers: Sentences containing known marker phrases
    4. Lecture boundary weighting: First 5 min and last 10 min get higher weight
    
    Args:
        transcript: List of segments with text, start, end fields
    
    Returns:
        Sorted list of emphasis segments with scores 0.0 to 1.0
    """
    if not transcript:
        return []

    total_duration = transcript[-1]["end"] if transcript else 0

    repetition_scores = _detect_repetition(transcript)
    pace_scores = _detect_pace_drops(transcript)
    marker_scores = _detect_definition_markers(transcript)
    boundary_scores = _calculate_boundary_weights(transcript, total_duration)

    emphasis_results = []
    for i, segment in enumerate(transcript):
        raw_score = (
            repetition_scores.get(i, 0.0) * 0.30 +
            pace_scores.get(i, 0.0) * 0.25 +
            marker_scores.get(i, 0.0) * 0.30 +
            boundary_scores.get(i, 0.0) * 0.15
        )

        signals = []
        if repetition_scores.get(i, 0) > 0:
            signals.append("repetition")
        if pace_scores.get(i, 0) > 0:
            signals.append("pace_drop")
        if marker_scores.get(i, 0) > 0:
            signals.append("definition_marker")
        if boundary_scores.get(i, 0) > 0:
            signals.append("lecture_boundary")

        if raw_score > 0.05:  # Minimum threshold to be considered emphasized
            emphasis_results.append({
                "text": segment["text"],
                "start": segment["start"],
                "end": segment["end"],
                "emphasis_score": round(min(raw_score, 1.0), 3),
                "signals": signals,
            })

    emphasis_results.sort(key=lambda x: x["emphasis_score"], reverse=True)

    if emphasis_results:
        max_score = emphasis_results[0]["emphasis_score"]
        if max_score > 0:
            for seg in emphasis_results:
                seg["emphasis_score"] = round(seg["emphasis_score"] / max_score, 3)

    return emphasis_results


def _detect_repetition(transcript: List[Dict]) -> Dict[int, float]:
    """
    Signal 1: Detect repeated key phrases within 120-second windows.
    If a 3+ word phrase appears more than twice in a 120-second window,
    all segments containing that phrase get a repetition score.
    """
    scores = {}
    window_size = 120  # seconds

    segment_ngrams = []
    for seg in transcript:
        words = _clean_words(seg["text"])
        ngrams = []
        for j in range(len(words) - 2):
            ngram = " ".join(words[j:j+3])
            ngrams.append(ngram)
        segment_ngrams.append(ngrams)

    for i, seg in enumerate(transcript):
        window_start = seg["start"]
        window_end = window_start + window_size

        window_ngram_counts = Counter()
        window_segment_indices = []

        for j, other_seg in enumerate(transcript):
            if other_seg["start"] >= window_start and other_seg["start"] <= window_end:
                window_segment_indices.append(j)
                window_ngram_counts.update(segment_ngrams[j])

        repeated_phrases = {
            ngram for ngram, count in window_ngram_counts.items()
            if count >= 2 and len(ngram.split()) >= 3
        }

        for j in window_segment_indices:
            for ngram in segment_ngrams[j]:
                if ngram in repeated_phrases:
                    scores[j] = scores.get(j, 0) + 0.3
                    break

    if scores:
        max_val = max(scores.values())
        if max_val > 0:
            scores = {k: min(v / max_val, 1.0) for k, v in scores.items()}

    return scores


def _detect_pace_drops(transcript: List[Dict]) -> Dict[int, float]:
    """
    Signal 2: Detect segments where the speaking pace drops significantly.
    If a segment's words-per-second is below 0.6x the average WPS,
    it indicates the professor slowed down to emphasize something.
    """
    scores = {}

    segment_wps = []
    for seg in transcript:
        duration = seg["end"] - seg["start"]
        if duration <= 0:
            segment_wps.append(0)
            continue
        word_count = len(seg["text"].split())
        wps = word_count / duration
        segment_wps.append(wps)

    valid_wps = [w for w in segment_wps if w > 0]
    if not valid_wps:
        return scores

    avg_wps = sum(valid_wps) / len(valid_wps)
    threshold = avg_wps * 0.6

    for i, wps in enumerate(segment_wps):
        if 0 < wps < threshold:
            pace_ratio = wps / avg_wps
            scores[i] = 1.0 - pace_ratio  # Inverted: slower = higher score

    return scores


def _detect_definition_markers(transcript: List[Dict]) -> Dict[int, float]:
    """
    Signal 3: Detect sentences containing known definition marker phrases.
    These phrases indicate the professor is explicitly defining or
    highlighting important concepts.
    """
    scores = {}

    for i, seg in enumerate(transcript):
        text_lower = seg["text"].lower()
        marker_count = 0

        for marker in DEFINITION_MARKERS:
            if marker in text_lower:
                marker_count += 1

        if marker_count > 0:
            scores[i] = min(marker_count * 0.5, 1.0)

    return scores


def _calculate_boundary_weights(transcript: List[Dict], total_duration: float) -> Dict[int, float]:
    """
    Signal 4: Weight the first 5 minutes and last 10 minutes more heavily.
    Professors typically introduce key points at the start and summarize
    at the end, making these boundary segments more likely to be on exams.
    """
    scores = {}

    if total_duration <= 0:
        return scores

    first_boundary = 5 * 60   # First 5 minutes
    last_boundary = total_duration - (10 * 60)  # Last 10 minutes

    for i, seg in enumerate(transcript):
        mid_time = (seg["start"] + seg["end"]) / 2

        if mid_time <= first_boundary:
            scores[i] = max(0, 1.0 - (mid_time / first_boundary)) * 0.5

        elif mid_time >= last_boundary and last_boundary > 0:
            progress = (mid_time - last_boundary) / (total_duration - last_boundary)
            scores[i] = min(progress, 1.0) * 0.6

    return scores


def _clean_words(text: str) -> List[str]:
    """Clean text into a list of lowercase words, removing punctuation."""
    text = re.sub(r'[^\w\s]', '', text.lower())
    return text.split()
