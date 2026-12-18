
import {supabase} from "./supabase";

export async function otpCatalog(server_key,service_slug,params={}){
 const {data,error}=await supabase.functions.invoke("moscat-otp-catalog",{
  body:{action:"catalog",server_key,service_slug,...params}
 });

 if(error){
  let detail=null;
  try{
   const response=error.context;
   if(response?.clone)detail=await response.clone().json();
  }catch{}
  throw new Error(detail?.message||error.message||"Catalogue request failed.");
 }

 if(!data?.success)throw new Error(data?.message||"Catalogue unavailable.");
 return data;
}

export async function otpHealth(server_key,service_slug="sms-otp"){
 const {data,error}=await supabase.functions.invoke("moscat-otp-catalog",{
  body:{action:"health",server_key,service_slug}
 });
 if(error)throw new Error(error.message);
 if(!data?.success)throw new Error(data?.message||"Connection check failed.");
 return data;
}

export const otpRows=v=>{
 if(Array.isArray(v))return v;
 for(const k of ["data","results","items","countries","services","prices","areas","durations"])
  if(Array.isArray(v?.[k]))return v[k];
 if(v?.data&&typeof v.data==="object")return otpRows(v.data);
 return [];
};

export const otpName=x=>typeof x==="string"?x:
 x?.serviceName||x?.service_name||x?.name||x?.title||x?.label||x?.service||x?.app||"Service";

export const otpId=x=>typeof x==="string"?x:
 x?.id??x?.service_id??x?.service??x?.name??otpName(x);

export const otpCountryName=x=>x?.name||x?.country_name||x?.country||x?.title||"Country";

export const otpCountryCode=x=>String(
 x?.iso||x?.iso2||x?.country_code||x?.short_name||x?.code||""
).toUpperCase();

export const otpCountryId=x=>x?.id??x?.country_id??x?.country??x?.code;

export const otpFlag=x=>{
 const code=otpCountryCode(x);
 return code.length===2
  ?String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0)))
  :x?.flag||"🌍";
};

export const otpPrice=x=>
 x?.selling_price_ngn??x?.selling_price??x?.price_ngn??x?.price??x?.cost??x?.amount??null;
