
import React,{useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {
 MessageSquareText,MessageCircle,Phone,Mail,Search,
 ChevronRight,Home,Ticket,HelpCircle,ArrowLeft
} from "lucide-react";

const faqs=[
 {q:"How do I fund my wallet?",a:"Open your Wallet page, choose an available funding method and follow the payment instructions. Keep your payment receipt until your deposit is confirmed."},
 {q:"What if my deposit has not arrived?",a:"Check your payment status and transaction reference. If your wallet is not credited, contact MOSCAT support on WhatsApp or email with your payment evidence."},
 {q:"How do I receive an SMS verification code?",a:"Open SMS OTP, select a supported platform and country, then follow the order instructions. Your OTP messages will appear in your order chat when received."},
 {q:"What if my SMS code does not arrive?",a:"Check the order countdown and status. Contact support with your order reference if you need assistance."},
 {q:"How do I request a refund?",a:"Refund eligibility depends on the service and provider confirmation. Contact support with your order ID and reason for the request."},
 {q:"How do I contact MOSCAT?",a:"You can reach us through WhatsApp, telephone or email using the official contact details on this page."},
 {q:"How do I update my profile?",a:"Open Settings or Profile from your dashboard to review and update your account details."}
];

export default function Support(){
 const [search,setSearch]=useState("");
 const [opened,setOpened]=useState(-1);
 const filtered=useMemo(()=>{
  const term=search.trim().toLowerCase();
  return faqs.map((item,index)=>({...item,index}))
   .filter(x=>!term||(x.q+" "+x.a).toLowerCase().includes(term));
 },[search]);

 const whatsapp="https://wa.me/2349030108446?text="+encodeURIComponent("Hello MOSCAT Support, I need assistance with my account.");
 const email="mailto:support@moscat.com.ng?subject="+encodeURIComponent("MOSCAT Support Request");
 const phone="tel:+2349022143559";

 return <div className="mc-support">
  <header className="mc-support-top">
   <div className="mc-support-avatars">
    <span>M</span><span>S</span><span>C</span>
   </div>
   <Link to="/dashboard" className="mc-support-cancel">Back</Link>
  </header>

  <section className="mc-support-hero">
   <small>WELCOME TO MOSCAT SUPPORT</small>
   <h1>Hi there 👋<br/>How can we help?</h1>
   <a className="mc-support-message" href={whatsapp} target="_blank" rel="noreferrer">
    <MessageSquareText size={22}/>
    <span>Send a message</span>
   </a>
  </section>

  <main className="mc-support-content">
   <section className="mc-support-contact">
    <p>Or contact us via</p>
    <a href={whatsapp} target="_blank" rel="noreferrer">
     <span className="mc-contact-icon mc-whatsapp"><MessageCircle/></span>
     <span><strong>WhatsApp support</strong><small>+234 903 010 8446</small></span>
     <ChevronRight/>
    </a>
    <a href={phone}>
     <span className="mc-contact-icon mc-phone"><Phone/></span>
     <span><strong>Call support</strong><small>+234 902 214 3559</small></span>
     <ChevronRight/>
    </a>
    <a href={email}>
     <span className="mc-contact-icon mc-email"><Mail/></span>
     <span><strong>Email support</strong><small>support@moscat.com.ng</small></span>
     <ChevronRight/>
    </a>
   </section>

   <section className="mc-support-faq">
    <label className="mc-support-search">
     <Search size={21}/>
     <input
      value={search}
      onChange={e=>{setSearch(e.target.value);setOpened(-1);}}
      placeholder="Search for help"
      aria-label="Search frequently asked questions"
     />
    </label>

    <div className="mc-support-faq-list">
     {filtered.length?filtered.map(item=>(
      <div className="mc-support-faq-item" key={item.index}>
       <button onClick={()=>setOpened(opened===item.index?-1:item.index)}>
        <span>{item.q}</span>
        <ChevronRight className={opened===item.index?"rotated":""}/>
       </button>
       {opened===item.index&&<p>{item.a}</p>}
      </div>
     )):<p className="mc-support-no-results">No matching help articles found.</p>}
    </div>
   </section>

   <p className="mc-support-footer">MOSCAT Support · We're here to help.</p>
  </main>

  <nav className="mc-support-nav">
   <Link to="/dashboard"><Home/><small>Home</small></Link>
   <Link to="/dashboard/otp-orders"><Ticket/><small>Tickets</small></Link>
   <Link to="/dashboard/support" className="active"><HelpCircle/><small>Help</small></Link>
  </nav>
 </div>;
}
