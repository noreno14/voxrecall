Feature: Voice-to-grade loop (the hero feature)
  The learner speaks an answer in German; on-device speech-to-text transcribes it;
  the on-device LLM grades it and returns a verdict, a one-line German hint, and a
  re-queue decision. A manual self-grade path is always available as a fallback.
  Automated by: acceptance/maestro/02_voice_to_grade.yaml and 03_self_grade_fallback.yaml

  Background:
    Given an open_single card is on top
    And the on-device model and de-DE recognizer are provisioned

  Scenario: Confirmed correct answer is graded correct and not re-queued
    When I hold Speak (testID speak-button) and dictate the reference answer
    And the transcript (testID transcript-text) shows my spoken answer
    And I tap Confirm (testID confirm-button)
    Then within 3 seconds a verdict badge (testID verdict-badge) shows "correct"
    And a German hint (testID verdict-hint) of at most 12 words is shown
    And the card is NOT re-queued

  Scenario: Editable transcript corrects a misheard medical term
    When the recognizer mis-transcribes a term
    And I edit the transcript field (testID transcript-edit) to the intended word
    And I tap Confirm
    Then grading uses the corrected text, not the raw transcript

  Scenario: Wrong answer is graded incorrect and re-queued
    When I dictate an answer that is not the reference concept
    And I tap Confirm
    Then the verdict badge shows "incorrect" or "partial"
    And the card is re-queued

  Scenario: Model or microphone failure degrades gracefully to self-grade
    Given the on-device model fails to load OR the model output does not parse as JSON
    Then the self-grade controls (testIDs selfgrade-got, selfgrade-partly, selfgrade-missed) are visible
    And selecting one records the attempt with grader = "self" and advances the deck
    And the app never blocks or crashes on the ML path

  Scenario: Grading latency stays interactive
    When I confirm an answer on an open_single card
    Then a verdict is shown within 5 seconds on an iPhone 14 (A15)
