
import React, { useEffect, useState } from "react";
import "./PlatformLogo.css";

const BRANDS = {
  whatsapp: ["whatsapp", "25D366"],
  facebook: ["facebook", "0866FF"],
  tiktok: ["tiktok", "FFFFFF"],
  telegram: ["telegram", "26A5E4"],
  instagram: ["instagram", "E4405F"],
  google: ["google", "4285F4"],
  youtube: ["youtube", "FF0033"],
  x: ["x", "FFFFFF"],
  twitter: ["x", "FFFFFF"],
  discord: ["discord", "5865F2"],
  snapchat: ["snapchat", "FFFC00"],
  signal: ["signal", "3A76F0"],
  linkedin: ["linkedin", "0A66C2"],
  reddit: ["reddit", "FF4500"],
  pinterest: ["pinterest", "BD081C"],
  microsoft: ["microsoft", "F25022"],
  apple: ["apple", "FFFFFF"],
  amazon: ["amazon", "FF9900"],
  netflix: ["netflix", "E50914"],
  spotify: ["spotify", "1DB954"],
  steam: ["steam", "FFFFFF"],
  uber: ["uber", "FFFFFF"],
  yahoo: ["yahoo", "6001D2"],
  outlook: ["microsoftoutlook", "0078D4"],
  gmail: ["gmail", "EA4335"],
  github: ["github", "FFFFFF"],
  vercel: ["vercel", "FFFFFF"],
  notion: ["notion", "FFFFFF"],
  canva: ["canva", "00C4CC"],
  openai: ["openai", "FFFFFF"],
  chatgpt: ["openai", "FFFFFF"],
  twitch: ["twitch", "9146FF"],
  ebay: ["ebay", "E53238"],
  paypal: ["paypal", "003087"],
  binance: ["binance", "F0B90B"],
  coinbase: ["coinbase", "0052FF"],
  bybit: ["bybit", "F7A600"],
  wise: ["wise", "9FE870"],
  wechat: ["wechat", "07C160"],
  line: ["line", "00C300"],
  viber: ["viber", "7360F2"],
  kakaotalk: ["kakaotalk", "FFCD00"],
  shopee: ["shopee", "EE4D2D"],
  lazada: ["lazada", "0F146D"],
  aliexpress: ["aliexpress", "FF4747"],
  bolt: ["bolt", "34D186"],
  grab: ["grab", "00B14F"],
  airbnb: ["airbnb", "FF5A5F"],
  booking: ["bookingdotcom", "003B95"],
  dropbox: ["dropbox", "0061FF"],
  proton: ["proton", "6D4AFF"],
  quora: ["quora", "B92B27"],
  vk: ["vk", "0077FF"],
  bluesky: ["bluesky", "1185FE"],
  mastodon: ["mastodon", "6364FF"],
  zoom: ["zoom", "2D8CFF"],
  adobe: ["adobe", "FF0000"],
  roblox: ["roblox", "FFFFFF"],
  cashapp: ["cashapp", "00D632"],
  doordash: ["doordash", "FF3008"],
  deliveroo: ["deliveroo", "00CCBC"]
};

const normalize = value =>
  String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export default function PlatformLogo({
  name,
  size = 44,
  className = ""
}) {
  const brand = BRANDS[normalize(name)];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [name]);

  const initials =
    String(name || "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      className={`mc-platform-logo ${className}`}
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: Math.round(size * 0.29)
      }}
      title={name}
      aria-label={`${name} logo`}
    >
      {brand && !failed ? (
        <img
          src={`https://cdn.simpleicons.org/${brand[0]}/${brand[1]}`}
          alt=""
          width={Math.round(size * 0.59)}
          height={Math.round(size * 0.59)}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="mc-platform-fallback">{initials}</span>
      )}
    </span>
  );
}
