
import React,{useState} from "react";
import InnerPage from "../components/InnerPage";

const topics=[
 "I need help with my account.",
 "My payment has not reflected.",
 "I have a problem with an SMS OTP order.",
 "I need help with a virtual card.",
 "I want to report a service problem."
];

export default function Support(){
 const [message,setMessage]=useState("");

 const encoded=encodeURIComponent(message.trim());
 const email=`mailto:Moscat@support.com?subject=${encodeURIComponent("MOSCAT Support Request")}&body=${encoded}`;
 const whatsapp=`https://wa.me/2349030108446?text=${encoded}`;

 return <InnerPage title="MOSCAT Support"
  desc="Choose a support channel or send us your message.">
  <div className="mos-content-card">
   <h2>MOSCAT AI Support</h2>
   <p>Choose a common question to prepare your message.</p>
   <div className="mos-support-topics">
    {topics.map((t,i)=><button key={i}
     className="mos-secondary-btn"
     onClick={()=>setMessage(t)}>{i+1}. {t}</button>)}
   </div>
   <label htmlFor="support-message">Your message</label>
   <textarea id="support-message" rows="5"
    maxLength="2000" value={message}
    onChange={e=>setMessage(e.target.value)}
    placeholder="Describe how we can help you..."/>
   <small>{message.length}/2000 characters</small>
   <p className="mos-form-note">
    AI chat replies require the MOSCAT AI support backend to be connected.
    You can send this message to our support team using the options below.
   </p>
  </div>

  <div className="mos-support-grid">
   <a className="mos-quick-card" href={email}>
    <span>📧</span><strong>Email Support</strong>
    <small>Moscat@support.com</small>
   </a>
   <a className="mos-quick-card"
    href={whatsapp} target="_blank" rel="noreferrer">
    <span>💬</span><strong>WhatsApp Support</strong>
    <small>+234 903 010 8446</small>
   </a>
   <a className="mos-quick-card" href="tel:09022143559">
    <span>📞</span><strong>Call MOSCAT</strong>
    <small>09022143559</small>
   </a>
  </div>
  <p className="mos-form-note">
   Enter a message before opening Email or WhatsApp so your message is included.
  </p>
 </InnerPage>;
}
