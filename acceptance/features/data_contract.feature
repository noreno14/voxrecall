Feature: Card dataset contract
  The bundled cards.json (output of prep.mjs) is the foundation everything else
  depends on. It must be clean, complete, and ordered for study.
  Automated by: acceptance/contract/cards_contract.mjs

  Scenario: Dataset is complete and clean
    Given the cards.json produced by prep.mjs from the source export
    Then it contains exactly 120 cards
    And no card prompt or answer text contains a "[cite:" token
    And every card topic has no leading or trailing whitespace
    And every card has a non-empty prompt and at least one answer
    And every card mode is one of: mcq_single, mcq_multi, open_single, open_multi

  Scenario: Dataset is ordered high-yield first
    Given the cards.json
    Then card yields are non-increasing from first to last
    And the first card has yield 4 (the highest frequency tier)

  Scenario: Mode distribution matches the verified source
    Given the cards.json
    Then the counts are open_single=58, open_multi=43, mcq_single=12, mcq_multi=7
