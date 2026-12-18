
import React from "react";

export default function InnerPage({title,desc,children}){
 return (
  <main className="mos-inner">
   <section className="mos-inner-content">
    <small>MOSCAT WORKSPACE</small>
    <h1>{title}</h1>
    {desc&&<p>{desc}</p>}
    {children}
   </section>
  </main>
 );
}
