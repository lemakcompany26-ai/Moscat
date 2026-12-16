
import React from "react";
import {Link,useLocation} from "react-router-dom";
import {ArrowLeft,Construction} from "lucide-react";

export default function ComingSoon({name}){const location=useLocation();return <main style={{minHeight:"100vh",background:"#08080b",color:"#f8f7fb",display:"grid",placeItems:"center",padding:24,textAlign:"center"}}><div style={{maxWidth:480}}><div style={{fontSize:45,color:"#a783ff",marginBottom:20}}><Construction size={45}/></div><small style={{color:"#a783ff",letterSpacing:2}}>MOSCAT PLATFORM</small><h1 style={{fontSize:34,margin:"14px 0"}}>{name||"Page"}</h1><p style={{color:"#aaa6b6",lineHeight:1.8}}>This page is reserved in the MOSCAT frontend structure. Its full interface will be added in a future development step.</p><p style={{color:"#777",fontSize:12}}>{location.pathname}</p><Link to="/" style={{display:"inline-flex",gap:8,alignItems:"center",background:"#9368ed",color:"#fff",padding:"13px 20px",borderRadius:9,textDecoration:"none",marginTop:15}}><ArrowLeft size={17}/> Back to home</Link></div></main>}
