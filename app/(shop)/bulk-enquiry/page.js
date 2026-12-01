'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import BotanicalBackdrop from '@/components/BotanicalBackdrop';

const inputClass =
  'w-full rounded-[4px] border border-[#FAD1DE] bg-white px-3.5 py-2.5 text-sm text-[#2A1620] placeholder:text-[#7B6470]/75 outline-none transition-colors focus:border-[#D6336C]';

function Field({ label, htmlFor, required, error, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="sr-only">
        {label}
        {required ? ' (required)' : ''}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-[11px] font-medium text-[#B00020]">{error}</p>
      )}
    </div>
  );
}

export default function BulkEnquiryPage() {
  const [productTypes, setProductTypes] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    pincode: '',
    phone: '',
    product: '',
    quantity: '',
    message: '',
    agree: false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState('');

  // Load categories and store contact numbers dynamically from backend APIs
  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/categories', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const names = (d?.topLevel || []).map((c) => c.name).filter(Boolean);
        setProductTypes(names.length ? [...names, 'Other'] : ['Other']);
      })
      .catch(() => {
        setProductTypes(['Other']);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCategories(false);
      });

    fetch('/api/admin/settings', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const rawPhone = String(d?.settings?.phone || '').trim();
        const digits = String(d?.settings?.whatsapp || rawPhone).replace(/\D/g, '');
        if (digits.length >= 10) {
          setWhatsappNumber(digits.length === 10 ? `91${digits}` : digits);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    if (submittedNotice) setSubmittedNotice('');
  }

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email';
    if (!form.address.trim()) e.address = 'Please enter your full address';
    if (!/^\d{6}$/.test(form.pincode.trim())) e.pincode = 'Enter a 6-digit pincode';
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, '').slice(-10))) {
      e.phone = 'Enter a valid 10-digit phone number';
    }
    if (!form.product) e.product = 'Select a product type';
    if (!form.quantity || Number(form.quantity) < 1) {
      e.quantity = 'Enter the required quantity';
    }
    if (!form.agree) e.agree = 'Please accept the Terms & Conditions';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function onSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;

    if (!whatsappNumber) {
      setErrors((prev) => ({
        ...prev,
        agree: 'WhatsApp contact is currently unavailable. Please call us directly.',
      }));
      return;
    }

    setSubmitting(true);
    const lines = [
      '*Bulk Order Enquiry*',
      '',
      `*Name:* ${form.name.trim()}`,
      `*Email:* ${form.email.trim()}`,
      `*Phone:* ${form.phone.trim()}`,
      `*Address:* ${form.address.trim()}`,
      `*Pincode:* ${form.pincode.trim()}`,
      `*Product Type:* ${form.product}`,
      `*Quantity Required:* ${form.quantity}`,
    ];
    if (form.message.trim()) {
      lines.push('', `*Additional Requirements:* ${form.message.trim()}`);
    }

    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setSubmittedNotice('Your enquiry is ready in WhatsApp. Our team will respond shortly!');
    setTimeout(() => setSubmitting(false), 300);
  }

  return (
    <section className="relative flex min-h-[calc(100vh-80px)] w-full items-center justify-center overflow-x-clip bg-[#FFF9F4] px-4 py-10 font-body sm:px-6 sm:py-12">
      {/* Subtle Animated Botanical Background */}
      <BotanicalBackdrop />

      {/* Centered Bulk Order Enquiry Card */}
      <div className="relative z-10 w-full max-w-[560px] rounded-[8px] border border-[#F0DDE2] border-t-[3px] border-t-[#E7B83F] bg-white p-5 shadow-[0_16px_44px_-18px_rgba(42,22,32,0.12)] sm:p-7 lg:p-9">
        <h1 className="text-center font-display text-[28px] font-semibold leading-tight tracking-tight text-[#C83269] sm:text-[34px]">
          Bulk Order Enquiry
        </h1>
        <div className="mx-auto mt-2.5 h-[2px] w-12 bg-[#E7B83F]" />
        <p className="mt-3 text-center text-xs text-[#7B6470] sm:text-sm">
          Fill in your details and we&apos;ll get back to you on WhatsApp.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-5 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="First Name" htmlFor="bulk-name" required error={errors.name}>
                <input
                  id="bulk-name"
                  type="text"
                  className={inputClass}
                  placeholder="First Name*"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                />
              </Field>

              <Field label="Email" htmlFor="bulk-email" required error={errors.email}>
                <input
                  id="bulk-email"
                  type="email"
                  className={inputClass}
                  placeholder="Email*"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                />
              </Field>
            </div>

            <Field label="Full Address" htmlFor="bulk-address" required error={errors.address}>
              <textarea
                id="bulk-address"
                rows={2}
                className={inputClass}
                placeholder="Full Address*"
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Pincode" htmlFor="bulk-pincode" required error={errors.pincode}>
                <input
                  id="bulk-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={inputClass}
                  placeholder="Pincode*"
                  value={form.pincode}
                  onChange={(e) => update('pincode', e.target.value.replace(/\D/g, ''))}
                />
              </Field>

              <Field label="Phone Number" htmlFor="bulk-phone" required error={errors.phone}>
                <input
                  id="bulk-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  className={inputClass}
                  placeholder="Phone Number*"
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value.replace(/[^\d+\s]/g, ''))}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Product Type" htmlFor="bulk-product" required error={errors.product}>
                <select
                  id="bulk-product"
                  disabled={loadingCategories}
                  className={`${inputClass} ${
                    form.product ? 'text-[#2A1620]' : 'text-[#7B6470]/75'
                  }`}
                  value={form.product}
                  onChange={(e) => update('product', e.target.value)}
                >
                  <option value="">
                    {loadingCategories ? 'Loading categories...' : 'Product Type*'}
                  </option>
                  {productTypes.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Required Quantity"
                htmlFor="bulk-quantity"
                required
                error={errors.quantity}
              >
                <input
                  id="bulk-quantity"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  className={inputClass}
                  placeholder="Required Quantity*"
                  value={form.quantity}
                  onChange={(e) => update('quantity', e.target.value)}
                />
              </Field>
            </div>

            <Field
              label="Additional Requirements"
              htmlFor="bulk-message"
              error={errors.message}
            >
              <textarea
                id="bulk-message"
                rows={2}
                className={inputClass}
                placeholder="Additional Requirements"
                value={form.message}
                onChange={(e) => update('message', e.target.value)}
              />
            </Field>

            <Field
              label="Accept Terms & Conditions"
              htmlFor="bulk-agree"
              required
              error={errors.agree}
            >
              <label
                htmlFor="bulk-agree"
                className="flex cursor-pointer items-start gap-2.5 text-xs text-[#2A1620]"
              >
                <input
                  id="bulk-agree"
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#D6336C]"
                  checked={form.agree}
                  onChange={(e) => update('agree', e.target.checked)}
                />
                <span>I agree to the Terms &amp; Conditions and Privacy Policy.*</span>
              </label>
            </Field>

            {submittedNotice && (
              <div className="flex items-center gap-2 rounded-[6px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{submittedNotice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[#D6336C] px-5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B02458] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <MessageCircle size={16} strokeWidth={1.85} />
              )}
              <span>{submitting ? 'Opening WhatsApp...' : 'Submit Enquiry'}</span>
            </button>
          </form>
      </div>
    </section>
  );
}
