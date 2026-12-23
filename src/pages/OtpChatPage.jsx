
import React, { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

export default function OtpChatPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (orderId) {
      navigate("/dashboard/otp-orders", {
        replace: true,
        state: { orderId }
      });
    }
  }, [orderId, navigate]);

  return null;
}
