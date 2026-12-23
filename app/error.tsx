"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page">
      <h1>HATID</h1>
      <p>Hindi makuha ang datos. Data unavailable.</p>
      <button onClick={reset}>Subukan muli · Retry</button>
    </main>
  );
}
