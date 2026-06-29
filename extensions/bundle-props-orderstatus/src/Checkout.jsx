import '@shopify/ui-extensions/preact';
import { render } from "preact";
import { useState, useEffect } from "preact/hooks";

export default async () => {
  render(<Extension />, document.body);
};

const HIDDEN_KEYS = ["_", "Carica", "Note e altre indicazioni", "Inserisci quanti"];
const EXACT_HIDDEN_KEYS = ["Color"];

function isVisible(key) {
  return !HIDDEN_KEYS.some(h => key.startsWith(h)) && !EXACT_HIDDEN_KEYS.includes(key);
}

function Extension() {
  const [attrs, setAttrs] = useState([]);

  useEffect(() => {
    const orderId = shopify.order?.value?.id;
    if (!orderId) return;

    fetch("shopify://customer-account/api/2026-04/graphql.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `{
          order(id: "${orderId}") {
            lineItems(first: 50) {
              nodes {
                title
                customAttributes { key value }
              }
            }
          }
        }`
      })
    })
    .then(r => r.json())
    .then(({ data }) => {
      const items = data?.order?.lineItems?.nodes ?? [];
      const result = items
        .filter(item => item.customAttributes?.length > 0)
        .map(item => ({
          title: item.title,
          attrs: item.customAttributes.filter(a => isVisible(a.key) && a.value)
        }))
        .filter(item => item.attrs.length > 0);
      setAttrs(result);
    })
    .catch(console.error);
  }, []);

  if (attrs.length === 0) return null;

  return (
    <s-stack gap="base">
      <s-text emphasis="bold">Dettagli ordine</s-text>
      {attrs.map((item, i) => (
        <s-stack key={i} gap="tight">
          <s-text emphasis="bold">{item.title}</s-text>
          {item.attrs.map(attr => (
            <s-text key={attr.key}>{attr.key}: {attr.value}</s-text>
          ))}
        </s-stack>
      ))}
    </s-stack>
  );
}