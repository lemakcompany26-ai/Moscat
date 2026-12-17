
import React from "react";

export default function InnerPage({ title, desc, children }) {
  return (
    <main className="mos-inner">
      <header className="mos-inner-header">
        <div className="mos-brand">
          MOSCAT<span>.</span>
        </div>
      </header>

      <section className="mos-inner-content">
        <small>MOSCAT WORKSPACE</small>
        <h1>{title}</h1>
        <p>{desc}</p>
        {children}
      </section>
    </main>
  );
}
