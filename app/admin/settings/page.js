'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2, Plus } from 'lucide-react';
import { INDIAN_STATES } from '@/lib/indianStates';
import { getYouTubeId } from '@/lib/youtube';

const LIVE_DAYS = [
  ['yesterday', 'Yesterday (replay)'],
  ['today', 'Today (live)'],
  ['tomorrow', 'Tomorrow (upcoming)']
];

const DEFAULT_SHOP_LINKS = [
  { label: 'All Bouquets', route: '/bouquets', enabled: true },
  { label: 'Combos', route: '/combos', enabled: true },
  { label: 'Gift Hampers', route: '/gift-hampers', enabled: true },
];

const DEFAULT_HELP_LINKS = [
  { label: 'Track Order', route: '/orders', enabled: true },
  { label: 'Wishlist', route: '/wishlist', enabled: true },
  { label: 'Offers', route: '/discounts', enabled: true },
  { label: 'Events & Bulk Orders', route: '/bulk-enquiries', enabled: true },
];

export default function AdminSettingsPage() {
  const [form, setForm] = useState(null);
  const [stateToAdd, setStateToAdd] = useState('');

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) =>
        setForm({
          ...d.settings,
          stateShipping: d.settings.stateShipping || [],
          shopLinks: d.settings.shopLinks?.length ? d.settings.shopLinks : DEFAULT_SHOP_LINKS,
          helpLinks: d.settings.helpLinks?.length ? d.settings.helpLinks : DEFAULT_HELP_LINKS,
          liveStreams: {
            yesterday: { title: '', url: '', ...d.settings.liveStreams?.yesterday },
            today: { title: '', url: '', ...d.settings.liveStreams?.today },
            tomorrow: { title: '', url: '', ...d.settings.liveStreams?.tomorrow }
          }
        })
      );
  }, []);

  async function submit(e) {
    e.preventDefault();

    const badDay = LIVE_DAYS.find(([day]) => {
      const url = form.liveStreams[day].url.trim();
      return url && !getYouTubeId(url);
    });
    if (badDay) {
      toast.error(`${badDay[1]}: not a valid YouTube link`);
      return;
    }

    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    if (res.ok) toast.success('Settings saved');
    else toast.error('Could not save settings');
  }

  function addStateRule() {
    if (!stateToAdd) return;
    if (form.stateShipping.some((r) => r.state === stateToAdd)) {
      toast.error(`${stateToAdd} already has a rule`);
      return;
    }
    setForm((f) => ({
      ...f,
      stateShipping: [
        ...f.stateShipping,
        { state: stateToAdd, enabled: true, pricePerKg: null, defaultShippingCharge: null, freeShippingAbove: null }
      ]
    }));
    setStateToAdd('');
  }

  function updateRule(idx, patch) {
    setForm((f) => ({
      ...f,
      stateShipping: f.stateShipping.map((r, i) => (i === idx ? { ...r, ...patch } : r))
    }));
  }

  function removeRule(idx) {
    setForm((f) => ({ ...f, stateShipping: f.stateShipping.filter((_, i) => i !== idx) }));
  }

  function updateLive(day, patch) {
    setForm((f) => ({
      ...f,
      liveStreams: { ...f.liveStreams, [day]: { ...f.liveStreams[day], ...patch } }
    }));
  }

  // Empty input = null = "use the global value"
  const numOrNull = (v) => (v === '' ? null : Number(v));

  if (!form) return <p className="text-brand-ink/50">Loading...</p>;

  const availableStates = INDIAN_STATES.filter((s) => !form.stateShipping.some((r) => r.state === s));

  return (
    <div className="w-full">
      <h1 className="font-display text-2xl font-bold text-brand-magenta mb-5">Store Settings</h1>
      <form onSubmit={submit} className="card-soft w-full p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Store Name</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.storeName || ''} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">WhatsApp Number (with country code)</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.whatsapp || ''} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">Phone</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">Email</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium">Address</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">Tagline</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">Opening hours (e.g. Mon-Sun, 7 AM - 10 PM)</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.openingHours || ''} onChange={(e) => setForm({ ...form, openingHours: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">Instagram Handle</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.instagram || ''} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">Delivery note (e.g. Same-day delivery across Chennai)</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.deliveryNote || ''} onChange={(e) => setForm({ ...form, deliveryNote: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">Top Bar Welcome Message (Black Top Bar)</label>
            <input
              placeholder="e.g. Vishnu Flora — Fresh blooms & gifts, shopping made for you"
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              value={form.topBarMessage || ''}
              onChange={(e) => setForm({ ...form, topBarMessage: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Google Maps link</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.mapUrl || ''} onChange={(e) => setForm({ ...form, mapUrl: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium">Pink Top Bar Marquee Announcements (separate items with |)</label>
            <input
              placeholder="e.g. Same-day delivery in Chennai | 100% fresh handpicked blooms | Custom bulk bouquets"
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              value={form.marqueeText || ''}
              onChange={(e) => setForm({ ...form, marqueeText: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Facebook link</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.facebook || ''} onChange={(e) => setForm({ ...form, facebook: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">YouTube link</label>
            <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.youtube || ''} onChange={(e) => setForm({ ...form, youtube: e.target.value })} />
          </div>
        </div>

        {/* ───────── Footer & Brand Display ───────── */}
        <div className="pt-4 border-t space-y-3">
          <h2 className="font-semibold text-sm">Footer &amp; Brand Display</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Footer Logo URL (optional)</label>
              <input
                placeholder="Uses store logo if blank"
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                value={form.footerLogo || ''}
                onChange={(e) => setForm({ ...form, footerLogo: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Developer Credit</label>
              <input
                placeholder="Crafted by Nexira Solutions"
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                value={form.developerCredit ?? 'Crafted by Nexira Solutions'}
                onChange={(e) => setForm({ ...form, developerCredit: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Footer Brand Description</label>
            <textarea
              rows={2}
              placeholder="Every bloom tells a beautiful story..."
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              value={form.footerDescription || ''}
              onChange={(e) => setForm({ ...form, footerDescription: e.target.value })}
            />
          </div>

          <div>
            <label className="text-sm font-medium">Developer Website URL (optional)</label>
            <input
              placeholder="https://..."
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              value={form.developerUrl || ''}
              onChange={(e) => setForm({ ...form, developerUrl: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium">Footer Background</label>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                value={form.footerBg || '#FFF0F5'}
                onChange={(e) => setForm({ ...form, footerBg: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium">Footer Text Color</label>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                value={form.footerTextColor || '#35252B'}
                onChange={(e) => setForm({ ...form, footerTextColor: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium">Footer Accent Color</label>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                value={form.footerAccentColor || '#D6336C'}
                onChange={(e) => setForm({ ...form, footerAccentColor: e.target.value })}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div>
              <p className="text-xs font-semibold mb-2">Shop Links (max 3)</p>
              <div className="space-y-2">
                {(form.shopLinks || []).slice(0, 3).map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.enabled !== false}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          shopLinks: f.shopLinks.map((l, i) =>
                            i === idx ? { ...l, enabled: e.target.checked } : l
                          ),
                        }))
                      }
                    />
                    <input
                      className="flex-1 border rounded px-2 py-1 text-xs"
                      value={item.label}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          shopLinks: f.shopLinks.map((l, i) =>
                            i === idx ? { ...l, label: e.target.value } : l
                          ),
                        }))
                      }
                    />
                    <input
                      className="w-28 border rounded px-2 py-1 text-xs"
                      value={item.route}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          shopLinks: f.shopLinks.map((l, i) =>
                            i === idx ? { ...l, route: e.target.value } : l
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold mb-2">Help Links</p>
              <div className="space-y-2">
                {(form.helpLinks || []).map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.enabled !== false}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          helpLinks: f.helpLinks.map((l, i) =>
                            i === idx ? { ...l, enabled: e.target.checked } : l
                          ),
                        }))
                      }
                    />
                    <input
                      className="flex-1 border rounded px-2 py-1 text-xs"
                      value={item.label}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          helpLinks: f.helpLinks.map((l, i) =>
                            i === idx ? { ...l, label: e.target.value } : l
                          ),
                        }))
                      }
                    />
                    <input
                      className="w-28 border rounded px-2 py-1 text-xs"
                      value={item.route}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          helpLinks: f.helpLinks.map((l, i) =>
                            i === idx ? { ...l, route: e.target.value } : l
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ───────── YouTube live ───────── */}
        <div className="pt-4 border-t">
          <h2 className="font-semibold text-sm">YouTube Live</h2>
          <p className="text-xs text-brand-ink/50 mb-3">
            Paste the YouTube live / video link for each day. Leave blank to hide that day on the website.
          </p>
          <div className="space-y-3">
            {LIVE_DAYS.map(([day, label]) => {
              const url = form.liveStreams[day].url;
              const invalid = url.trim() && !getYouTubeId(url);
              return (
                <div key={day} className="border rounded-lg p-3">
                  <label className="text-sm font-medium">{label}</label>
                  <input
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                    placeholder="Title (optional), e.g. Saree Collection Live – 8 PM"
                    value={form.liveStreams[day].title}
                    onChange={(e) => updateLive(day, { title: e.target.value })}
                  />
                  <input
                    className={`w-full border rounded-lg px-3 py-2 text-sm mt-2 ${invalid ? 'border-red-400' : ''}`}
                    placeholder="https://www.youtube.com/live/XXXXXXXXXXX"
                    value={url}
                    onChange={(e) => updateLive(day, { url: e.target.value })}
                  />
                  {invalid && <p className="text-xs text-red-500 mt-1">Not a valid YouTube link.</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* ───────── Global shipping ───────── */}
        <div className="pt-4 border-t">
          <h2 className="font-semibold text-sm">Default shipping (all states)</h2>
          <p className="text-xs text-brand-ink/50">
            Applies to every state that doesn&apos;t have its own rule below. Total weight = pieces in cart × weight per piece.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Weight per Piece (grams)</label>
            <input
              type="number"
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              value={form.weightPerPiece ?? 0}
              onChange={(e) => setForm({ ...form, weightPerPiece: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Price per Kg (₹)</label>
            <input
              type="number"
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
              value={form.pricePerKg ?? 0}
              onChange={(e) => setForm({ ...form, pricePerKg: Number(e.target.value) })}
            />
          </div>
        </div>
        <p className="text-xs text-brand-ink/50 -mt-1">
          e.g. 250g per piece and ₹60/kg means a 3-piece order (750g) rounds up to 1kg → ₹60 shipping.
        </p>

        <div>
          <label className="text-sm font-medium">Default Shipping Charge (₹)</label>
          <input
            type="number"
            className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
            value={form.defaultShippingCharge ?? 0}
            onChange={(e) => setForm({ ...form, defaultShippingCharge: Number(e.target.value) })}
          />
          <p className="text-xs text-brand-ink/50 mt-1">
            Used instead of the weight calculation if Weight per Piece or Price per Kg is 0.
          </p>
        </div>

        <div>
          <label className="text-sm font-medium">Free Shipping Above (₹)</label>
          <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.freeShippingAbove ?? 0} onChange={(e) => setForm({ ...form, freeShippingAbove: Number(e.target.value) })} />
          <p className="text-xs text-brand-ink/50 mt-1">0 disables free shipping.</p>
        </div>

        {/* ───────── State-wise shipping ───────── */}
        <div className="pt-4 border-t">
          <h2 className="font-semibold text-sm">State-wise shipping</h2>
          <p className="text-xs text-brand-ink/50 mb-3">
            Add a state to override the defaults for it. Leave a field blank to use the default above.
            Untick &quot;Deliver&quot; to stop orders to that state. Weight per piece is always global.
          </p>

          <div className="flex gap-2 mb-3">
            <select
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
              value={stateToAdd}
              onChange={(e) => setStateToAdd(e.target.value)}
            >
              <option value="">Select a state…</option>
              {availableStates.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button type="button" onClick={addStateRule} disabled={!stateToAdd} className="btn-primary text-sm flex items-center gap-1 disabled:opacity-50">
              <Plus size={14} /> Add state
            </button>
          </div>

          {form.stateShipping.length === 0 ? (
            <p className="text-xs text-brand-ink/50">No state rules yet. All states use the default shipping.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-brand-ink/60 border-b">
                    <th className="py-2 pr-2 font-medium">State</th>
                    <th className="py-2 px-2 font-medium">Deliver</th>
                    <th className="py-2 px-2 font-medium">₹ / kg</th>
                    <th className="py-2 px-2 font-medium">Flat ₹</th>
                    <th className="py-2 px-2 font-medium">Free above ₹</th>
                    <th className="py-2 pl-2" />
                  </tr>
                </thead>
                <tbody>
                  {form.stateShipping.map((r, idx) => (
                    <tr key={r.state} className="border-b align-middle" style={{ opacity: r.enabled === false ? 0.6 : 1 }}>
                      <td className="py-2 pr-2 whitespace-nowrap">{r.state}</td>
                      <td className="py-2 px-2">
                        <input
                          type="checkbox"
                          checked={r.enabled !== false}
                          onChange={(e) => updateRule(idx, { enabled: e.target.checked })}
                        />
                      </td>
                      {['pricePerKg', 'defaultShippingCharge', 'freeShippingAbove'].map((field) => (
                        <td key={field} className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            placeholder="default"
                            disabled={r.enabled === false}
                            className="w-24 border rounded-lg px-2 py-1 text-sm disabled:bg-neutral-50"
                            value={r[field] ?? ''}
                            onChange={(e) => updateRule(idx, { [field]: numOrNull(e.target.value) })}
                          />
                        </td>
                      ))}
                      <td className="py-2 pl-2">
                        <button type="button" onClick={() => removeRule(idx)} className="text-brand-magenta" title="Remove rule">
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="pt-4 border-t">
          <label className="text-sm font-medium">SEO Title</label>
          <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.seoTitle || ''} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-medium">SEO Description</label>
          <textarea className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.seoDescription || ''} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} />
        </div>
        <button className="btn-primary text-sm">Save Settings</button>
      </form>
    </div>
  );
}