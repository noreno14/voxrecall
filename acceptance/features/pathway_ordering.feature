Feature: Pathway picker
  The learner can choose how cards are ordered. v1 ships one real algorithm
  (Default) plus an honest cheap Adaptive and a Manual filter.
  Automated by: acceptance/maestro/04_pathway_and_export.yaml

  Scenario: Default mode orders by high yield then recency
    Given Default (High-yield) mode is selected (testID mode-default)
    Then cards are presented in non-increasing yield order
    And ties are broken by the most recent exam appearance

  Scenario: Adaptive mode resurfaces a missed card sooner
    Given Adaptive mode is selected (testID mode-adaptive)
    When I grade the top card as incorrect
    Then that card reappears within the next 5 cards (not at the end)

  Scenario: Manual mode filters the deck by topic
    Given Manual mode is selected (testID mode-manual)
    When I filter to topic "Multiple Sklerose"
    Then every card in the deck has topic "Multiple Sklerose"
    And the deck size equals 35

  Scenario: Accuracy chart and export reflect the session
    Given I have graded at least 3 cards across 2 topics
    Then the accuracy-by-topic chart (testID chart-accuracy) shows a bar per attempted topic
    When I tap Export (testID export-json-button)
    Then a JSON file of the attempt log is produced
