
import React,{useState} from "react";
import {Link,useParams} from "react-router-dom";
import {services} from "../data/services";

export default function ServicePage(){
  const {slug}=useParams();
  const service=services.find(item=>item.slug===slug);
  const [values,setValues]=useState({});
  const [notice,setNotice]=useState("");

  if(!service) return (
    <main className="mos-service-page">
      <h1>Service not found</h1>
      <Link to="/services">Back to services</Link>
    </main>
  );

  function update(field,value){
    setValues(old=>({...old,[field]:value}));
  }

  function submit(event){
    event.preventDefault();
    setNotice("Your details are ready. Ordering will be enabled when MOSCAT backend integration is complete.");
  }

  return (
    <main className="mos-service-page">
      <div className="mos-service-breadcrumb">
        <Link to="/">Home</Link> / <Link to="/services">Services</Link> / {service.name}
      </div>

      <section className="mos-detail-hero">
        <span className="mos-service-icon">{service.icon}</span>
        <span className="mos-eyebrow">{service.category}</span>
        <h1>{service.name}</h1>
        <p>{service.description}</p>
      </section>

      <section className="mos-detail-layout">
        <div className="mos-detail-info">
          <h2>About this service</h2>
          <p>{service.details}</p>
          <div className="mos-info-box">
            <strong>Availability and pricing</strong>
            <p>Live availability, provider prices and fees will appear here after the relevant provider is connected.</p>
          </div>
          <h3>Before you continue</h3>
          <ul>
            <li>Sign in to access your MOSCAT account.</li>
            <li>Check service availability and displayed charges.</li>
            <li>Review your details before confirming an order.</li>
          </ul>
        </div>

        <form className="mos-order-card" onSubmit={submit}>
          <span className="mos-eyebrow">SERVICE REQUEST</span>
          <h2>Get started</h2>
          {service.fields.map((field,index)=>(
            <label className="mos-form-field" key={field}>
              <span>{field}</span>
              <input
                required
                value={values[field]||""}
                onChange={event=>update(field,event.target.value)}
                placeholder={`Enter ${field.toLowerCase()}`}
              />
            </label>
          ))}
          <button className="mos-primary-btn" type="submit">{service.button}</button>
          {notice&&<p className="mos-notice" role="status">{notice}</p>}
          <p className="mos-form-note">This is a frontend preview. No payment or order is processed yet.</p>
          <Link className="mos-login-link" to="/login">Already have an account? Sign in</Link>
        </form>
      </section>

      <section className="mos-related">
        <h2>Explore other services</h2>
        <div className="mos-related-grid">
          {services.filter(item=>item.slug!==slug).slice(0,4).map(item=>(
            <Link key={item.slug} to={`/services/${item.slug}`} className="mos-related-card">
              <span>{item.icon}</span>
              <strong>{item.name}</strong>
              <small>Explore ↗</small>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
