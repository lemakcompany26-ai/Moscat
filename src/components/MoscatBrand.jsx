
import React from "react";
import { Link } from "react-router-dom";
import { moscatAvatar } from "../lib/avatar";

export function MoscatLogo({ admin = false }) {
  return (
    <Link to="/" className={`moscat-auth-logo ${admin ? "admin" : ""}`}>
      <svg viewBox="0 0 72 72" role="img" aria-label="MOSCAT logo">
        <defs>
          <linearGradient id="moscatLogoGradient" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#dc65ff" />
            <stop offset=".55" stopColor="#982cff" />
            <stop offset="1" stopColor="#5414ce" />
          </linearGradient>
        </defs>
        <path fill="url(#moscatLogoGradient)" d="M5 23 29 7q4-3 8 0l12 9 12-9q4-3 8 0l-2 13-18 13-12-9-18 13-7 24H3l10-34-8-4Zm26 25 20-14 12 8-20 14-12-8ZM13 51l13-9 12 9 13-9 13 9-21 15-12-9-12 9H8l5-15Z"/>
      </svg>
      <span>
        <b>MOSCAT</b>
        <small>Connect · Access · Pay</small>
      </span>
    </Link>
  );
}

export function MoscatAvatar({
  name = "MOSCAT User",
  admin = false,
  size = 104,
  className = ""
}) {
  const avatar = moscatAvatar(admin ? "MOSCAT Administrator" : name);

  return (
    <div
      className={`moscat-avatar-ring ${admin ? "is-admin" : ""} ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={avatar}
        alt="MOSCAT custom avatar"
        width={size}
        height={size}
        loading="eager"
      />
      {admin && <span className="moscat-avatar-crown">♛</span>}
    </div>
  );
}
