
import React from "react";
import {Link} from "react-router-dom";
import {services} from "../data/services";

export default function ServicesPage(){
  return (
    <main className="mos-service-page">
      <section className="mos-service-hero">
        <span className="mos-eyebrow">MOSCAT SERVICES</span>
        <h1>Everything you need, in one place.</h1>
        <p>Explore digital services, connectivity, verification and payment options from one dashboard.</p>
        <Link className="mos-primary-btn" to="/register">Create an account</Link>
      </section>
      <section className="mos-service-grid">
        {services.map(service=>(
          <Link className="mos-service-card" to={`/services/${service.slug}`} key={service.slug}>
            <span className="mos-service-icon">{service.icon}</span>
            <small>{service.category}</small>
            <h2>{service.name}</h2>
            <p>{service.description}</p>
            <span className="mos-service-link">Explore service ↗</span>
          </Link>
        ))}
      </section>
    </main>
  );
}
