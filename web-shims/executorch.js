// WEB-ONLY mock of react-native-executorch. The real on-device LLM runs only on
// iOS. On web we return a "ready" model whose generate() yields a canned JSON
// verdict so the grade -> verdict UI flow can be exercised in a browser.
const React = require("react");

const LLAMA3_2_1B_SPINQUANT = "web-mock://llama-3.2-1b-spinquant.pte";
const LLAMA3_2_1B_TOKENIZER = "web-mock://llama-3.2-1b-tokenizer.bin";

function useLLM() {
  const [response, setResponse] = React.useState("");
  const [isGenerating, setIsGenerating] = React.useState(false);
  const apiRef = React.useRef(null);
  if (!apiRef.current) {
    apiRef.current = {
      generate: async (_prompt) => {
        setIsGenerating(true);
        await new Promise((r) => setTimeout(r, 250));
        // Canned, schema-valid verdict (clearly labelled as the web demo).
        setResponse(
          JSON.stringify({
            verdict: "partial",
            matched: [0],
            coverage: 0.5,
            hint: "[Web-Demo] Echte KI-Bewertung nur auf iOS.",
            requeue: true,
          })
        );
        setIsGenerating(false);
      },
      interrupt: () => {},
    };
  }
  return {
    isReady: true,
    isModelReady: true,
    isGenerating,
    isModelGenerating: isGenerating,
    response,
    downloadProgress: 1,
    error: null,
    generate: apiRef.current.generate,
    interrupt: apiRef.current.interrupt,
  };
}

module.exports = { useLLM, LLAMA3_2_1B_SPINQUANT, LLAMA3_2_1B_TOKENIZER };
