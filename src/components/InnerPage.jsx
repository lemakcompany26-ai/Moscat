
import React from "react";
import {Link} from "react-router-dom";
export default function InnerPage({title,desc,children}){return <main className="mos-inner"><header><Link to="/" className="mos-brand">MOSCAT<span>.</span></Link><nav><Link to="/dashboard">Dashboard</Link><Link to="/services">Services</Link><Link to="/login">Login</Link></nav></header><section className="mos-inner-content"><small>MOSCAT WORKSPACE</small><h1>{title}</h1><p>{desc}</p>{children}</section></main>}
