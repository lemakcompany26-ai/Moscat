
import React from "react";
import InnerPage from "../components/InnerPage";
import {services} from "../data/services";
export default function AdminServices(){return <InnerPage title="Service Management" desc="Review the service catalogue and provider connection status."><div className="mos-content-card">{services.map(s=><div className="mos-admin-service" key={s.slug}><span>{s.icon} {s.name}</span><small>Provider connection pending</small></div>)}</div></InnerPage>}
