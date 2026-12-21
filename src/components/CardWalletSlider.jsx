
import React, { useEffect, useRef, useState } from "react";
import "./CardWalletSlider.css";

const cardSlides = [
  {
    id: "usd",
    currency: "USD",
    name: "MOSCAT USD CARD",
    symbol: "$",
    fee: "$3,000 NGN",
    balance: "$ •••• ••••",
    label: "International Dollar Card",
    brand: "VISA",
    className: "usd-card",
    description: "Your dollar card for international online payments.",
  },
  {
    id: "ngn",
    currency: "NGN",
    name: "MOSCAT NAIRA CARD",
    symbol: "₦",
    fee: "₦2,000",
    balance: "₦ •••• ••••",
    label: "Naira Virtual Card",
    brand: "MASTERCARD",
    className: "ngn-card",
    description: "Your naira card for convenient online payments.",
  },
];

export default function CardWalletSlider({ onCreateCard }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [showBalance, setShowBalance] = useState(false);
  const touchStart = useRef(null);

  const activeCard = cardSlides[activeIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % cardSlides.length);
      setShowBalance(false);
    }, 4500);

    return () => clearInterval(timer);
  }, []);

  const changeSlide = (index) => {
    setActiveIndex(index);
    setShowBalance(false);
  };

  const nextSlide = () => {
    changeSlide((activeIndex + 1) % cardSlides.length);
  };

  const previousSlide = () => {
    changeSlide(
      (activeIndex - 1 + cardSlides.length) % cardSlides.length
    );
  };

  const handleTouchStart = (event) => {
    touchStart.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStart.current === null) return;

    const difference =
      touchStart.current - event.changedTouches[0].clientX;

    if (Math.abs(difference) > 45) {
      difference > 0 ? nextSlide() : previousSlide();
    }

    touchStart.current = null;
  };

  return (
    <section className="moscat-card-slider">
      <div className="mcs-heading">
        <div>
          <span className="mcs-eyebrow">MOSCAT FINANCIAL</span>
          <h2>Your virtual card wallet</h2>
          <p>Choose a card and enjoy secure online payments.</p>
        </div>
        <span className="mcs-live-indicator">
          <i /> CARD WALLET
        </span>
      </div>

      <div
        className="mcs-slider-area"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          className="mcs-arrow mcs-prev"
          onClick={previousSlide}
          aria-label="Previous card"
        >
          ‹
        </button>

        <div className="mcs-card-stage">
          <div className={`mcs-card-design ${activeCard.className}`}>
            <div className="mcs-card-top">
              <div className="mcs-brand-logo">
                <span className="mcs-logo-symbol">M</span>
                <span>MOSCAT</span>
              </div>
              <span className="mcs-card-type">VIRTUAL</span>
            </div>

            <div className="mcs-card-middle">
              <div className="mcs-card-currency">
                {activeCard.symbol}
              </div>
              <div>
                <span className="mcs-card-label">
                  {activeCard.label}
                </span>
                <h3>{activeCard.name}</h3>
              </div>
            </div>

            <div className="mcs-card-bottom">
              <div>
                <span>CARDHOLDER</span>
                <strong>YOUR NAME</strong>
              </div>
              <div className="mcs-card-network">
                {activeCard.brand}
              </div>
            </div>

            <div className="mcs-card-decoration mcs-decoration-one" />
            <div className="mcs-card-decoration mcs-decoration-two" />
          </div>

          <div className="mcs-slide-dots">
            {cardSlides.map((card, index) => (
              <button
                key={card.id}
                type="button"
                className={index === activeIndex ? "active" : ""}
                onClick={() => changeSlide(index)}
                aria-label={`Show ${card.currency} card`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          className="mcs-arrow mcs-next"
          onClick={nextSlide}
          aria-label="Next card"
        >
          ›
        </button>
      </div>

      <div className="mcs-balance-preview">
        <div className="mcs-balance-icon">
          <span>{activeCard.symbol}</span>
        </div>

        <div className="mcs-balance-info">
          <span>{activeCard.currency} CARD BALANCE</span>
          <strong>
            {showBalance ? "••••••••" : activeCard.balance}
          </strong>
          <small>Protected card balance</small>
        </div>

        <button
          type="button"
          className="mcs-view-balance"
          onClick={() => {
            setShowBalance(false);
            if (onCreateCard) {
              onCreateCard({
                action: "view_balance",
                currency: activeCard.currency,
              });
            }
          }}
        >
          <span>⌁</span>
          View securely
        </button>
      </div>

      <div className="mcs-card-description">
        <div>
          <span className="mcs-selected-label">SELECTED CARD</span>
          <h3>{activeCard.currency} Virtual Card</h3>
          <p>{activeCard.description}</p>
        </div>

        <div className="mcs-fee">
          <span>CREATION FEE</span>
          <strong>
            {activeCard.currency === "USD" ? "₦3,000" : "₦2,000"}
          </strong>
        </div>
      </div>

      <button
        type="button"
        className="mcs-create-button"
        onClick={() =>
          onCreateCard?.({
            action: "create",
            currency: activeCard.currency,
          })
        }
      >
        Create {activeCard.currency} Card
        <span>→</span>
      </button>

      <p className="mcs-slider-note">
        Select your preferred card. Creation fees are charged from
        your MOSCAT main wallet before the application form opens.
      </p>
    </section>
  );
}
