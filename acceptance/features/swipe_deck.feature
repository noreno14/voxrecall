Feature: Swipe deck (react-tinder-card)
  The learner reviews cards as a swipeable deck, high-yield first, and files
  each card by swiping. Automated by: acceptance/maestro/01_smoke_swipe.yaml

  Background:
    Given the app launches in Default (High-yield) mode
    And the deck is loaded from the bundled cards.json

  Scenario: First card is the highest-yield item
    Then the top card (testID card-front) is visible
    And it shows a yield-4 question (the session starts with the most exam-frequent item)

  Scenario: Reveal shows clean reference answers
    When I tap Reveal (testID reveal-button)
    Then the card back (testID card-back) shows the reference answer(s)
    And no answer text contains a "[cite:" token

  Scenario: Swipe right files a card as known and advances
    Given a card has been revealed and graded
    When I swipe the top card to the right
    Then an attempt with verdict context is written to the local log
    And the next card becomes the top card

  Scenario: Swipe left re-queues a card for later in the session
    When I swipe the top card to the left
    Then the card is marked for re-queue
    And the next card becomes the top card
