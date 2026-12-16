
import {useState} from 'react';
import {Routes,Route,Navigate} from 'react-router-dom';
import {
 Home,History,ShoppingCart,Settings,Grid2X2,Mail,
 Smartphone,Shield,Plane,Wallet,Headphones,Menu,X,
 Search,Copy,Sun,UserRound
} from 'lucide-react';

const services=[
 ['SMS OTP','Receive verification codes',Smartphone],
 ['EMAIL OTP','Temporary email inboxes',Mail],
 ['RENT NUMBER','Rent numbers for longer use',Smartphone],
 ['PROXIES','Private proxy services',Shield],
 ['TRAVEL eSIMS','Stay connected while travelling',Plane],
 ['VIRTUAL CARDS','Virtual payment cards',Wallet]
];

function App(){
 const [tab,setTab]=useState('Home');
 const [menu,setMenu]=useState(false);

 return <div className="app-shell">
  <header className="topbar">
   <button className="icon-btn mobile-menu"
    onClick={()=>setMenu(!menu)}>
    {menu?<X/>:<Menu/>}
   </button>

   <div className="brand-mark">
    M<span>OSCAT</span>
   </div>

   <div className="top-actions">
    <button className="icon-btn"><Sun/></button>
    <button className="icon-btn"><Headphones/></button>
    <div className="avatar">M</div>
   </div>
  </header>

  <main className="main-content">
   <Routes>
    <Route path="/" element={<Dashboard/>}/>
    <Route path="/history" element={
     <SimplePage title="Transaction History"
      subtitle="Review your wallet activity and purchases."/>
    }/>
    <Route path="/orders" element={
     <SimplePage title="My Orders"
      subtitle="Track your active and completed orders."/>
    }/>
    <Route path="/settings" element={
     <SimplePage title="Settings"
      subtitle="Manage your MOSCAT account."/>
    }/>
    <Route path="/sms" element={
     <ServicePage title="SMS OTP"
      subtitle="Choose a service to receive verification."/>
    }/>
    <Route path="/email" element={
     <ServicePage title="Email OTP"
      subtitle="Choose an email domain and purchase."/>
    }/>
    <Route path="/rent" element={
     <ServicePage title="Rent Number"
      subtitle="Choose a country and rental service."/>
    }/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
   </Routes>
  </main>

  <nav className="bottom-nav">
   {[
    ['Home',Home,'/'],
    ['History',History,'/history'],
    ['',Grid2X2,'/'],
    ['Orders',ShoppingCart,'/orders'],
    ['Settings',Settings,'/settings']
   ].map(([label,Icon,path],i)=>
    <button key={i}
     className={(tab===label?'active ':'')+
      (i===2?'nav-center':'')}
     onClick={()=>{
      setTab(label||'Home');
      window.location.href=path;
     }}>
     <Icon/>
     <small>{label||'Services'}</small>
    </button>
   )}
  </nav>
 </div>;
}

function Dashboard(){
 return <>
  <section className="welcome">
   <div className="welcome-row">
    <div>
     <p className="eyebrow">GOOD EVENING</p>
     <h2>@moscat_user</h2>
    </div>
    <div className="avatar large">M</div>
   </div>

   <div className="account-chip">
    MOSCAT Wallet
    <b>•••• ••••</b>
    <Copy size={17}/>
   </div>

   <div className="balance-row">
    <div>
     <p className="muted">Available Balance</p>
     <h1>₦0.00</h1>
    </div>
    <button className="outline-btn">
     <Wallet size={18}/> Fund Wallet
    </button>
   </div>
  </section>

  <section className="service-panel">
   <div className="service-grid">
    {services.map(([name,desc,Icon])=>
     <a className="service-tile"
      href={
       name==='SMS OTP'?'/sms':
       name==='EMAIL OTP'?'/email':
       name==='RENT NUMBER'?'/rent':'#'
      }
      key={name}>
      <span className="service-icon">
       <Icon/>
      </span>
      <b>{name}</b>
      <small>{desc}</small>
     </a>
    )}
   </div>
  </section>

  <section className="section-head">
   <div>
    <p className="eyebrow">YOUR ACCOUNT</p>
    <h3>Quick overview</h3>
   </div>
   <span className="live-dot">● READY</span>
  </section>

  <div className="overview-grid">
   <div className="overview-card">
    <span>Wallet balance</span>
    <strong>₦0.00</strong>
    <small>Available to spend</small>
   </div>
   <div className="overview-card">
    <span>Active orders</span>
    <strong>0</strong>
    <small>Orders in progress</small>
   </div>
  </div>

  <section className="section-head activity-head">
   <div>
    <p className="eyebrow">RECENT ACTIVITY</p>
    <h3>Latest transactions</h3>
   </div>
   <a href="/history">VIEW ALL</a>
  </section>

  <div className="empty-state">
   <div className="empty-icon"><History/></div>
   <b>No transactions yet</b>
   <p>Your purchases and wallet activity will appear here.</p>
  </div>
 </>;
}

function ServicePage({title,subtitle}){
 const [search,setSearch]=useState('');

 const items=[
  'WhatsApp','TikTok','Snapchat','Instagram',
  'Google','Telegram','Facebook'
 ];

 const prices=[3650,2120,2090,2165,2750,1800,2300];

 const filtered=items.filter(x=>
  x.toLowerCase().includes(search.toLowerCase())
 );

 return <>
  <div className="page-heading">
   <a href="/">‹</a>
   <div>
    <h2>{title}</h2>
    <p>{subtitle}</p>
   </div>
  </div>

  <button className="primary-btn full">
   <Smartphone size={18}/>
   MY {title==='Email OTP'?'EMAILS':'NUMBERS'}
  </button>

  <div className="search-box">
   <Search/>
   <input
    value={search}
    onChange={e=>setSearch(e.target.value)}
    placeholder="Search services..."
   />
  </div>

  {filtered.map(x=>{
   const i=items.indexOf(x);
   return <div className="list-row" key={x}>
    <div className="service-icon"><Smartphone/></div>
    <div className="row-copy">
     <b>{x}</b>
     <small>{title} verification</small>
    </div>
    <strong>
     ₦{prices[i].toLocaleString('en-NG')}.00
    </strong>
    <button className="buy-btn">Buy</button>
   </div>;
  })}
 </>;
}

function SimplePage({title,subtitle}){
 return <>
  <div className="page-heading">
   <a href="/">‹</a>
   <div>
    <h2>{title}</h2>
    <p>{subtitle}</p>
   </div>
  </div>

  <div className="empty-state">
   <div className="empty-icon"><UserRound/></div>
   <b>Nothing to show yet</b>
   <p>Your {title.toLowerCase()} will appear here.</p>
  </div>
 </>;
}

export default App;
