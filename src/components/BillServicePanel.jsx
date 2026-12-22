
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  AlertCircle,
  Check,
  ChevronRight,
  Copy,
  Lightbulb,
  Loader2,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Ticket,
  Tv,
  Wifi,
  X,
} from "lucide-react";
import "./BillServicePanel.css";

const NETWORKS = [
  { id: 1, name: "MTN", color: "#facc15", text: "#171717" },
  { id: 2, name: "Glo", color: "#16a34a", text: "#ffffff" },
  { id: 3, name: "Airtel", color: "#dc2626", text: "#ffffff" },
  { id: 4, name: "9mobile", color: "#047857", text: "#ffffff" },
];

const CABLES = ["GOtv", "StarTimes", "DStv", "Showmax"];

const SERVICE_META = {
  airtime: {
    title: "Buy Airtime",
    description: "Recharge any supported Nigerian network.",
    icon: Smartphone,
  },
  "data-bundles": {
    title: "Buy Data",
    description: "Choose a network and purchase a data plan.",
    icon: Wifi,
  },
  electricity: {
    title: "Electricity Payment",
    description: "Verify your meter and purchase electricity.",
    icon: Lightbulb,
  },
  "cable-tv": {
    title: "Cable TV",
    description: "Verify your decoder and renew your subscription.",
    icon: Tv,
  },
  "betting-funding": {
    title: "Betting Funding",
    description: "Verify your account and fund your wallet.",
    icon: Ticket,
  },
  "education-pins": {
    title: "Education PINs",
    description: "Purchase examination pins and vouchers.",
    icon: ShieldCheck,
  },
};

const money = (value) =>
  `₦${Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const makeRequestId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `MOSCAT-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const rowsOf = (data) => {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];

  for (const key of [
    "plans",
    "providers",
    "billers",
    "items",
    "data",
    "prices",
    "networks",
  ]) {
    if (Array.isArray(data[key])) return data[key];
  }

  return [];
};

const sellingPrice = (item) => {
  const value = Number(
    item?.selling_price_ngn ??
      item?.price_ngn ??
      item?.amount ??
      item?.price ??
      0
  );

  return Number.isFinite(value) && value > 0 ? value : 0;
};

/* Ignore empty names and the old generic placeholder. */
const firstText = (...values) =>
  values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      String(value).trim() &&
      !/^available option$/i.test(String(value).trim())
  );

/*
 * Extract the data size from the available Bigisub catalogue fields.
 * Numeric size values below 1024 are treated as MB.
 */

const formatDataSize = (item) => {
  const sizeFields = [
    item?.size,
    item?.data_size,
    item?.plan_size,
    item?.volume,
    item?.data_volume,
    item?.allowance,
    item?.capacity,
    item?.datavolume,
  ];

  // First use a complete size such as "1.5GB" or "500MB".
  for (const candidate of sizeFields) {
    if (candidate === undefined || candidate === null || candidate === "") {
      continue;
    }

    const match = String(candidate).trim().match(
      /^(\d+(?:\.\d+)?)\s*(MB|GB|TB)$/i
    );

    if (match) {
      return `${Number(Number(match[1]).toFixed(2))} ${match[2].toUpperCase()}`;
    }
  }

  // Bigisub may return size: 16.5 and plan_volume: "GB".
  const unitFields = [
    item?.plan_volume,
    item?.size_unit,
    item?.volume_unit,
    item?.data_unit,
    item?.unit,
  ];

  let unit = "";
  let volumeAmount = null;

  for (const field of unitFields) {
    if (!field) continue;

    const match = String(field).trim().match(
      /^(?:(\d+(?:\.\d+)?)\s*)?(MB|GB|TB)$/i
    );

    if (match) {
      unit = match[2].toUpperCase();

      if (match[1] !== undefined) {
        volumeAmount = Number(match[1]);
      }

      break;
    }
  }

  const numericSize = sizeFields.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      value !== "" &&
      Number.isFinite(Number(String(value).replace(/,/g, ""))) &&
      Number(value) > 0
  );

  // Use Bigisub's explicit unit for numeric size values.
  if (numericSize !== undefined && unit && volumeAmount === null) {
    return `${Number(Number(numericSize).toFixed(2))} ${unit}`;
  }

  // Convert a combined volume such as 1536MB when needed.
  if (volumeAmount !== null && unit) {
    if (unit === "MB" && volumeAmount >= 1024) {
      return `${Number((volumeAmount / 1024).toFixed(2))} GB`;
    }

    if (unit === "GB" && volumeAmount >= 1024) {
      return `${Number((volumeAmount / 1024).toFixed(2))} TB`;
    }

    return `${Number(volumeAmount.toFixed(2))} ${unit}`;
  }

  // Fallback when Bigisub supplies no separate unit.
  if (numericSize !== undefined) {
    const size = Number(String(numericSize).replace(/,/g, ""));

    if (size >= 1024 * 1024) {
      return `${Number((size / (1024 * 1024)).toFixed(2))} TB`;
    }

    if (size >= 1024) {
      return `${Number((size / 1024).toFixed(2))} GB`;
    }

    return `${Number(size.toFixed(2))} MB`;
  }

  // Extract the size from the plan name if available.
  const name =
    item?.name ||
    item?.plan_name ||
    item?.product_name ||
    item?.description ||
    item?.title ||
    item?.variation_name ||
    "";

  const match = String(name).match(
    /\b\d+(?:\.\d+)?\s*(?:MB|GB|TB)\b/i
  );

  return match ? match[0].replace(/\s+/g, " ").toUpperCase() : "";
};

const getLabel = (item) => {
  const named = firstText(
    item?.name,
    item?.plan_name,
    item?.product_name,
    item?.description,
    item?.title,
    item?.variation_name,
    item?.package_name
  );

  if (named) {
    const name = String(named).trim();

    if (/\b\d+(?:\.\d+)?\s*(?:mb|gb|tb)\b/i.test(name)) {
      return name;
    }

    const size = formatDataSize(item);
    return size ? `${size} — ${name}` : name;
  }

  const size = formatDataSize(item);

  return size || (item?.code ? String(item.code) : "Data plan");
};

const getValue = (item) =>
  item?.value ??
  item?.id ??
  item?.code ??
  item?.variation_id ??
  item?.plan_id ??
  item?.name ??
  "";

const normalisePhone = (value) =>
  String(value || "").replace(/\D/g, "");

const validPhone = (value) =>
  /^(070|080|081|090|091)\d{8}$/.test(normalisePhone(value));

export default function BillServicePanel({ service }) {
  const meta = SERVICE_META[service] || SERVICE_META.airtime;
  const Icon = meta.icon;

  const [loading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [catalog, setCatalog] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const [verified, setVerified] = useState(null);

  const [form, setForm] = useState({
    network: 1,
    phone_number: "",
    amount: "",
    plan: "",
    company: "",
    meter_no: "",
    meter_type: "prepaid",
    cable_name: "GOtv",
    smartcard_number: "",
    biller_code: "",
    customer_id: "",
    education_type: "",
    quantity: "1",
    email: "",
  });

  const update = useCallback((key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
    setNotice("");

    if (
      [
        "company",
        "meter_no",
        "meter_type",
        "cable_name",
        "smartcard_number",
        "biller_code",
        "customer_id",
      ].includes(key)
    ) {
      setVerified(null);
    }
  }, []);

  // Existing Bigisub backend function and action contract.
  const call = useCallback(async (action, payload = {}) => {
    const { data, error: invokeError } =
      await supabase.functions.invoke("moscat-bigisub-bills", {
        body: {
          action,
          ...payload,
        },
      });

    if (invokeError) {
      throw new Error(
        invokeError.message || "Unable to contact the service."
      );
    }

    if (!data?.success) {
      throw new Error(
        data?.message ||
          data?.error ||
          "The request could not be completed."
      );
    }

    return data;
  }, []);

  const loadCatalog = useCallback(
    async (kind, extra = {}) => {
      setCatalogLoading(true);
      setError("");
      setNotice("");

      try {
        const result = await call("catalog", {
          kind,
          ...extra,
        });

        const rows = rowsOf(result);
        setCatalog(rows);

        if (!rows.length) {
          setNotice(
            "No options are available right now. Please refresh shortly."
          );
        }
      } catch (requestError) {
        setCatalog([]);
        setError(
          requestError.message || "Could not load available options."
        );
      } finally {
        setCatalogLoading(false);
      }
    },
    [call]
  );

  useEffect(() => {
    setCatalog([]);
    setVerified(null);
    setReceipt(null);
    setError("");
    setNotice("");

    if (service === "airtime") {
      loadCatalog("airtime_networks");
    } else if (service === "data-bundles") {
      loadCatalog("data_plans", { network: 1 });
    } else if (service === "electricity") {
      loadCatalog("electricity_providers");
    } else if (service === "betting-funding") {
      loadCatalog("betting_billers");
    } else if (service === "education-pins") {
      loadCatalog("education_prices");
    } else if (service === "cable-tv") {
      loadCatalog("cable_plans", { cable_name: "GOtv" });
    }
  }, [service, loadCatalog]);

  useEffect(() => {
    if (service !== "data-bundles") return;

    loadCatalog("data_plans", {
      network: Number(form.network),
    });
  }, [service, form.network, loadCatalog]);

  useEffect(() => {
    if (service !== "cable-tv") return;

    loadCatalog("cable_plans", {
      cable_name: form.cable_name,
    });
  }, [service, form.cable_name, loadCatalog]);

  const selectedPlan = useMemo(
    () =>
      catalog.find(
        (item) =>
          String(getValue(item)) === String(form.plan)
      ),
    [catalog, form.plan]
  );

  const planPrice = sellingPrice(selectedPlan);
  const enteredAmount = Number(form.amount || 0);

  const estimatedPrice = useMemo(() => {
    if (service === "data-bundles" || service === "cable-tv") {
      return planPrice;
    }

    if (service === "education-pins") {
      return planPrice * Math.max(1, Number(form.quantity || 1));
    }

    return enteredAmount;
  }, [service, planPrice, enteredAmount, form.quantity]);

  const verifyCustomer = async () => {
    setError("");
    setNotice("");
    setVerified(null);

    try {
      setVerifying(true);

      let result;

      if (service === "electricity") {
        if (!form.company || !form.meter_no.trim()) {
          throw new Error(
            "Select your electricity provider and enter your meter number."
          );
        }

        result = await call("electricity_verify", {
          company: form.company,
          meter_no: form.meter_no.trim(),
          meter_type: form.meter_type,
        });
      } else if (service === "betting-funding") {
        if (!form.biller_code || !form.customer_id.trim()) {
          throw new Error(
            "Select a betting platform and enter your customer ID."
          );
        }

        result = await call("betting_validate", {
          biller_code: form.biller_code,
          customer_id: form.customer_id.trim(),
        });
      } else if (service === "cable-tv") {
        if (!form.smartcard_number.trim()) {
          throw new Error(
            "Enter your smartcard or IUC number."
          );
        }

        result = await call("cable_verify", {
          cable_name: form.cable_name,
          smartcard_number: form.smartcard_number.trim(),
        });
      } else {
        throw new Error("Verification is not available for this service.");
      }

      const customer =
        result?.customer ||
        result?.customer_name ||
        result?.name ||
        result?.data?.customer ||
        null;

      setVerified({
        ...result,
        customer,
      });

      setNotice("Customer details verified successfully.");
    } catch (requestError) {
      setError(requestError.message || "Verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  const validatePurchase = () => {
    if (
      ["airtime", "data-bundles", "electricity"].includes(service) &&
      !validPhone(form.phone_number)
    ) {
      throw new Error("Enter a valid Nigerian phone number.");
    }

    if (service === "airtime" && enteredAmount < 25) {
      throw new Error("The minimum airtime amount is ₦25.");
    }

    if (service === "data-bundles" && !form.plan) {
      throw new Error("Select a data plan first.");
    }

    if (service === "electricity") {
      if (!verified) {
        throw new Error("Verify your meter before continuing.");
      }

      if (enteredAmount < 500) {
        throw new Error("The minimum electricity payment is ₦500.");
      }
    }

    if (service === "cable-tv") {
      if (!verified) {
        throw new Error("Verify your decoder before continuing.");
      }

      if (!form.plan) {
        throw new Error("Select a subscription plan.");
      }
    }

    if (service === "betting-funding") {
      if (!verified) {
        throw new Error("Verify your betting account first.");
      }

      if (enteredAmount < 100 || enteredAmount > 1000000) {
        throw new Error(
          "Enter an amount between ₦100 and ₦1,000,000."
        );
      }
    }

    if (service === "education-pins") {
      if (!form.plan) {
        throw new Error("Select an education product.");
      }

      if (!form.email.trim()) {
        throw new Error("Enter your email address.");
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        throw new Error("Enter a valid email address.");
      }

      if (Number(form.quantity) < 1) {
        throw new Error("Quantity must be at least one.");
      }

      if (!Number.isInteger(Number(form.quantity))) {
        throw new Error("Quantity must be a whole number.");
      }
    }

    if (
      ["data-bundles", "cable-tv", "education-pins"].includes(service) &&
      estimatedPrice <= 0
    ) {
      throw new Error(
        "The final selling price is not available. Refresh the plans."
      );
    }
  };

  const purchase = async () => {
    if (loading || catalogLoading || verifying) return;

    setError("");
    setNotice("");

    try {
      validatePurchase();

      const amount = [
        "data-bundles",
        "cable-tv",
        "education-pins",
      ].includes(service)
        ? estimatedPrice
        : enteredAmount;

      const confirmed = window.confirm(
        `Confirm this purchase for ${money(amount)}? Your Moscat wallet will be charged only if the server successfully processes the order.`
      );

      if (!confirmed) return;

      setLoading(true);

      const payload = {
        service,
        request_id: makeRequestId(),
      };

      if (service === "airtime") {
        Object.assign(payload, {
          network: Number(form.network),
          phone_number: normalisePhone(form.phone_number),
          amount: enteredAmount,
        });
      }

      if (service === "data-bundles") {
        Object.assign(payload, {
          network: Number(form.network),
          plan: form.plan,
          phone_number: normalisePhone(form.phone_number),
        });
      }

      if (service === "electricity") {
        Object.assign(payload, {
          company: form.company,
          meter_no: form.meter_no.trim(),
          meter_type: form.meter_type,
          phone_number: normalisePhone(form.phone_number),
          amount: enteredAmount,
        });
      }

      if (service === "betting-funding") {
        Object.assign(payload, {
          biller_code: form.biller_code,
          customer_id: form.customer_id.trim(),
          amount: enteredAmount,
        });
      }

      if (service === "cable-tv") {
        Object.assign(payload, {
          cable_name: form.cable_name,
          plan: form.plan,
          smartcard_number: form.smartcard_number.trim(),
          phone_number: normalisePhone(form.phone_number),
        });
      }

      if (service === "education-pins") {
        Object.assign(payload, {
          education_type: form.education_type,
          plan: form.plan,
          quantity: Number(form.quantity),
          email: form.email.trim(),
        });
      }

      const result = await call("purchase", payload);
      const order = result?.order || result?.data || result;

      setReceipt({
        service,
        amount: Number(
          order?.amount ??
            order?.selling_price_ngn ??
            amount
        ),
        reference:
          order?.reference ||
          order?.request_id ||
          order?.transaction_reference ||
          payload.request_id,
        recipient:
          order?.phone_number ||
          order?.meter_no ||
          order?.customer_id ||
          order?.smartcard_number ||
          form.phone_number ||
          form.email ||
          "Moscat customer",
        status: order?.status || "successful",
        date: new Date().toLocaleString("en-NG"),
        token: order?.token || order?.electricity_token || "",
        units: order?.units || order?.units_purchased || "",
        raw: order,
      });

      setNotice("Purchase request completed successfully.");
      setVerified(null);
    } catch (requestError) {
      setError(
        requestError.message || "Purchase could not be completed."
      );
    } finally {
      setLoading(false);
    }
  };

  const copyReference = async () => {
    if (!receipt?.reference) return;

    try {
      await navigator.clipboard.writeText(receipt.reference);
      setNotice("Transaction reference copied.");
    } catch {
      setNotice(`Reference: ${receipt.reference}`);
    }
  };

  const refreshOptions = () => {
    if (service === "airtime") {
      loadCatalog("airtime_networks");
    } else if (service === "data-bundles") {
      loadCatalog("data_plans", {
        network: Number(form.network),
      });
    } else if (service === "electricity") {
      loadCatalog("electricity_providers");
    } else if (service === "betting-funding") {
      loadCatalog("betting_billers");
    } else if (service === "education-pins") {
      loadCatalog("education_prices");
    } else if (service === "cable-tv") {
      loadCatalog("cable_plans", {
        cable_name: form.cable_name,
      });
    }
  };

  const renderNetworkChoices = () => (
    <div className="mb-network-grid">
      {NETWORKS.map((network) => (
        <button
          type="button"
          key={network.id}
          className={`mb-network ${
            Number(form.network) === network.id ? "active" : ""
          }`}
          style={{
            background: network.color,
            color: network.text,
          }}
          aria-pressed={Number(form.network) === network.id}
          onClick={() => {
            update("network", network.id);
            update("plan", "");
          }}
        >
          {network.name}
          {Number(form.network) === network.id && (
            <Check size={16} />
          )}
        </button>
      ))}
    </div>
  );

  const renderCatalogSelect = (
    label,
    value,
    onChange,
    placeholder
  ) => (
    <label className="mb-field">
      <span>{label}</span>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>

        {catalog.map((item, index) => (
          <option
            key={`${getValue(item)}-${index}`}
            value={getValue(item)}
          >
            {getLabel(item)}
            {sellingPrice(item)
              ? ` — ${money(sellingPrice(item))}`
              : ""}
          </option>
        ))}
      </select>
    </label>
  );

  // Two-column plan cards for Data and Cable.
  const renderPlanCards = () => (
    <div className="mb-plan-list">
      {catalog.map((item, index) => {
        const value = String(getValue(item));
        const active = String(form.plan) === value;
        const price = sellingPrice(item);

        const type = String(
          item?.type ??
          item?.plan_type ??
          item?.category ??
          item?.package_type ??
          item?.variation_type ??
          (service === "cable-tv" ? "SUBSCRIPTION" : "DATA")
        )
          .replace(/[_-]+/g, " ")
          .toUpperCase();

        /*
         * Moscat custom validity display.
         * Every data card displays 30 days, regardless of Bigisub's
         * validity label. The original provider plan and purchase
         * parameters are not modified.
         */
        const validity =
          service === "data-bundles"
            ? "30 days"
            : item?.validity ??
              item?.duration ??
              item?.validity_period ??
              item?.days ??
              "";

        const planTitle =
          service === "data-bundles"
            ? formatDataSize(item) || getLabel(item)
            : getLabel(item);

        return (
          <button
            type="button"
            key={`${value}-${index}`}
            className={`mb-plan-card ${active ? "active" : ""}`}
            onClick={() => update("plan", value)}
            aria-pressed={active}
          >
            <span className="mb-plan-card-top">
              <span className="mb-plan-info">
                <strong>{planTitle}</strong>

                {validity && (
                  <small className="mb-plan-validity">
                    {typeof validity === "number"
                      ? `${validity} days`
                      : validity}
                  </small>
                )}
              </span>

              <span className="mb-plan-tag">{type}</span>
            </span>

            <span className="mb-plan-card-bottom">
              <span className="mb-plan-price">
                {price ? money(price) : "Price unavailable"}
              </span>

              {active && (
                <span className="mb-plan-selected">
                  <Check size={14} />
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );

  const receiptText = receipt
    ? [
        "MOSCAT TRANSACTION RECEIPT",
        `Service: ${SERVICE_META[receipt.service]?.title}`,
        `Amount: ${money(receipt.amount)}`,
        `Recipient: ${receipt.recipient}`,
        `Reference: ${receipt.reference}`,
        `Status: ${receipt.status}`,
        `Date: ${receipt.date}`,
        receipt.token ? `Token: ${receipt.token}` : "",
        receipt.units ? `Units: ${receipt.units}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const shareReceipt = async () => {
    if (!receipt) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Moscat transaction receipt",
          text: receiptText,
        });
      } else {
        await navigator.clipboard.writeText(receiptText);
        setNotice("Receipt copied. You can paste and share it.");
      }
    } catch (shareError) {
      if (shareError?.name !== "AbortError") {
        try {
          await navigator.clipboard.writeText(receiptText);
          setNotice("Receipt copied. You can paste and share it.");
        } catch {
          setNotice(
            "Unable to share automatically. Please copy the receipt details."
          );
        }
      }
    }
  };

  return (
    <section className="mb-wrap">
      <div className="mb-service-heading">
        <div className="mb-service-icon">
          <Icon size={23} />
        </div>

        <div>
          <h2>{meta.title}</h2>
          <p>{meta.description}</p>
        </div>
      </div>

      {error && (
        <div className="mb-alert mb-alert-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mb-alert mb-alert-success" role="status">
          <Check size={17} />
          <span>{notice}</span>
        </div>
      )}

      {catalogLoading && (
        <div className="mb-loading">
          <Loader2 size={18} className="mb-spin" />
          Loading live options...
        </div>
      )}

      {service === "airtime" && (
        <>
          <label className="mb-field">
            <span>Network</span>

            <select
              value={form.network}
              onChange={(event) =>
                update("network", Number(event.target.value))
              }
            >
              {NETWORKS.map((network) => (
                <option key={network.id} value={network.id}>
                  {network.name}
                </option>
              ))}
            </select>
          </label>

          <label className="mb-field">
            <span>Phone number</span>

            <input
              value={form.phone_number}
              onChange={(event) =>
                update("phone_number", event.target.value)
              }
              inputMode="numeric"
              maxLength={11}
              placeholder="08012345678"
            />
          </label>

          <label className="mb-field">
            <span>Amount (₦)</span>

            <input
              type="number"
              min="25"
              value={form.amount}
              onChange={(event) =>
                update("amount", event.target.value)
              }
              placeholder="Enter amount"
            />
          </label>
        </>
      )}

      {service === "data-bundles" && (
        <>
          <span className="mb-label">Choose network</span>

          {renderNetworkChoices()}

          <label className="mb-field">
            <span>Phone number</span>

            <input
              value={form.phone_number}
              onChange={(event) =>
                update("phone_number", event.target.value)
              }
              inputMode="numeric"
              maxLength={11}
              placeholder="08012345678"
            />
          </label>

          <div className="mb-section-title">
            Available data plans
          </div>

          {catalog.length > 0 ? (
            renderPlanCards()
          ) : (
            !catalogLoading && (
              <p className="mb-muted">
                No data plans available for this network.
              </p>
            )
          )}
        </>
      )}

      {service === "electricity" && (
        <>
          {renderCatalogSelect(
            "Electricity provider",
            form.company,
            (value) => update("company", value),
            "Select provider"
          )}

          <label className="mb-field">
            <span>Meter number</span>

            <input
              value={form.meter_no}
              onChange={(event) =>
                update("meter_no", event.target.value)
              }
              placeholder="Enter meter number"
            />
          </label>

          <label className="mb-field">
            <span>Meter type</span>

            <select
              value={form.meter_type}
              onChange={(event) =>
                update("meter_type", event.target.value)
              }
            >
              <option value="prepaid">Prepaid</option>
              <option value="postpaid">Postpaid</option>
            </select>
          </label>

          <button
            type="button"
            className="mb-secondary-btn"
            onClick={verifyCustomer}
            disabled={verifying || catalogLoading}
          >
            {verifying ? "Verifying..." : "Verify meter"}
          </button>

          {verified && (
            <div className="mb-verified">
              <Check size={17} />
              Meter verified
              {verified.customer && ` — ${verified.customer}`}
            </div>
          )}

          <label className="mb-field">
            <span>Phone number</span>

            <input
              value={form.phone_number}
              onChange={(event) =>
                update("phone_number", event.target.value)
              }
              inputMode="numeric"
              maxLength={11}
              placeholder="08012345678"
            />
          </label>

          <label className="mb-field">
            <span>Amount (₦)</span>

            <input
              type="number"
              min="500"
              value={form.amount}
              onChange={(event) =>
                update("amount", event.target.value)
              }
              placeholder="Minimum ₦500"
            />
          </label>
        </>
      )}

      {service === "cable-tv" && (
        <>
          <div className="mb-field">
            <span>TV provider</span>

            <div className="mb-network-grid">
              {CABLES.map((cable, index) => {
                const colors = [
                  ["#facc15", "#171717"],
                  ["#2563eb", "#ffffff"],
                  ["#dc2626", "#ffffff"],
                  ["#7c3aed", "#ffffff"],
                ][index];

                const active = form.cable_name === cable;

                return (
                  <button
                    type="button"
                    key={cable}
                    className={`mb-network ${active ? "active" : ""}`}
                    style={{
                      background: colors[0],
                      color: colors[1],
                    }}
                    aria-pressed={active}
                    onClick={() => {
                      update("cable_name", cable);
                      update("plan", "");
                    }}
                  >
                    {cable}
                    {active && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="mb-field">
            <span>Smartcard / IUC number</span>

            <input
              value={form.smartcard_number}
              onChange={(event) =>
                update("smartcard_number", event.target.value)
              }
              placeholder="Enter decoder number"
            />
          </label>

          <button
            type="button"
            className="mb-secondary-btn"
            onClick={verifyCustomer}
            disabled={verifying || catalogLoading}
          >
            {verifying ? "Verifying..." : "Verify decoder"}
          </button>

          {verified && (
            <div className="mb-verified">
              <Check size={17} />
              Decoder verified
              {verified.customer && ` — ${verified.customer}`}
            </div>
          )}

          <div className="mb-section-title">
            Subscription plans
          </div>

          {catalog.length > 0 ? (
            renderPlanCards()
          ) : (
            !catalogLoading && (
              <p className="mb-muted">
                No subscription plans available.
              </p>
            )
          )}

          <label className="mb-field">
            <span>Phone number</span>

            <input
              value={form.phone_number}
              onChange={(event) =>
                update("phone_number", event.target.value)
              }
              inputMode="numeric"
              maxLength={11}
              placeholder="08012345678"
            />
          </label>
        </>
      )}

      {service === "betting-funding" && (
        <>
          {renderCatalogSelect(
            "Betting platform",
            form.biller_code,
            (value) => update("biller_code", value),
            "Select betting platform"
          )}

          <label className="mb-field">
            <span>Customer ID</span>

            <input
              value={form.customer_id}
              onChange={(event) =>
                update("customer_id", event.target.value)
              }
              placeholder="Enter betting account ID"
            />
          </label>

          <button
            type="button"
            className="mb-secondary-btn"
            onClick={verifyCustomer}
            disabled={verifying || catalogLoading}
          >
            {verifying ? "Verifying..." : "Verify account"}
          </button>

          {verified && (
            <div className="mb-verified">
              <Check size={17} />
              Account verified
              {verified.customer && ` — ${verified.customer}`}
            </div>
          )}

          <label className="mb-field">
            <span>Amount (₦)</span>

            <input
              type="number"
              min="100"
              max="1000000"
              value={form.amount}
              onChange={(event) =>
                update("amount", event.target.value)
              }
              placeholder="Enter amount"
            />
          </label>
        </>
      )}

      {service === "education-pins" && (
        <>
          {renderCatalogSelect(
            "Examination product",
            form.education_type,
            (value) => {
              update("education_type", value);
              update("plan", "");
            },
            "Select examination product"
          )}

          {catalog.length > 0 && (
            <>
              <div className="mb-section-title">
                Available products
              </div>

              {renderPlanCards()}
            </>
          )}

          <label className="mb-field">
            <span>Quantity</span>

            <input
              type="number"
              min="1"
              step="1"
              value={form.quantity}
              onChange={(event) =>
                update("quantity", event.target.value)
              }
            />
          </label>

          <label className="mb-field">
            <span>Email address</span>

            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                update("email", event.target.value)
              }
              placeholder="you@example.com"
            />
          </label>
        </>
      )}

      {estimatedPrice > 0 && (
        <div className="mb-total">
          <span>Estimated total</span>
          <strong>{money(estimatedPrice)}</strong>
        </div>
      )}

      <button
        type="button"
        className="mb-buy-btn"
        onClick={purchase}
        disabled={loading || catalogLoading || verifying}
      >
        {loading ? (
          <>
            <Loader2 size={18} className="mb-spin" />
            Processing purchase...
          </>
        ) : (
          <>
            <ShieldCheck size={18} />
            Continue with wallet
            <ChevronRight size={18} />
          </>
        )}
      </button>

      <p className="mb-secure-note">
        <ShieldCheck size={14} />
        Your wallet is charged by the secure Moscat backend after order
        validation.
      </p>

      <button
        type="button"
        className="mb-refresh-btn"
        onClick={refreshOptions}
        disabled={catalogLoading || loading}
      >
        <RefreshCw size={15} />
        {catalogLoading ? "Refreshing..." : "Refresh live options"}
      </button>

      {receipt && (
        <div className="mb-receipt-overlay">
          <div
            className="mb-receipt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mb-receipt-title"
          >
            <button
              type="button"
              className="mb-receipt-close"
              onClick={() => setReceipt(null)}
              aria-label="Close receipt"
            >
              <X size={20} />
            </button>

            <div className="mb-receipt-success">
              <Check size={25} />
            </div>

            <h3 id="mb-receipt-title">Purchase completed</h3>
            <p>Your transaction response has been received.</p>

            <div className="mb-receipt-amount">
              {money(receipt.amount)}
            </div>

            <div className="mb-receipt-details">
              <div>
                <span>Service</span>
                <strong>
                  {SERVICE_META[receipt.service]?.title}
                </strong>
              </div>

              <div>
                <span>Recipient</span>
                <strong>{receipt.recipient}</strong>
              </div>

              <div>
                <span>Reference</span>
                <strong>{receipt.reference}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{receipt.status}</strong>
              </div>

              <div>
                <span>Date</span>
                <strong>{receipt.date}</strong>
              </div>

              {receipt.token && (
                <div>
                  <span>Electricity token</span>
                  <strong>{receipt.token}</strong>
                </div>
              )}

              {receipt.units && (
                <div>
                  <span>Units</span>
                  <strong>{receipt.units}</strong>
                </div>
              )}
            </div>

            <button
              type="button"
              className="mb-secondary-btn"
              onClick={copyReference}
            >
              <Copy size={16} />
              Copy transaction reference
            </button>

            <button
              type="button"
              className="mb-buy-btn"
              onClick={shareReceipt}
            >
              <Receipt size={17} />
              Share receipt
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
