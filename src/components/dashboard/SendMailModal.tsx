import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Send, Loader2, Mail } from 'lucide-react';
import type { Property } from '../../types';
import { apiRequest, formatCurrency } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';

interface SendMailModalProps {
  property: Property;
  onClose: () => void;
  onSent: () => void;
}

export const SendMailModal: React.FC<SendMailModalProps> = ({ property, onClose, onSent }) => {
  const { notify } = useToast();
  const { playInteraction } = useSound();

  const [recipientName, setRecipientName] = useState('Alexander Rothschild');
  const [recipientEmail, setRecipientEmail] = useState('a.rothschild@private-office.ch');
  const [subject, setSubject] = useState(
    `Private Dossier: ${property.title} (${property.code}) — ${formatCurrency(property.price)}`
  );
  const [body, setBody] = useState(
    `Dear Client,\n\nPlease find the private architectural dossier for ${property.title} located at ${property.location}. Listed at ${formatCurrency(property.price)}, this ${property.category.toLowerCase()} offers ${property.sqft ? `${property.sqft.toLocaleString()} sqft` : property.lot_area} of bespoke living space.\n\nReply directly to schedule a private twilight viewing.\n\nWarm regards,\nAURELIA Private Estates`
  );
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          recipient_name: recipientName,
          recipient_email: recipientEmail,
          property_code: property.code,
          subject,
          body,
        }),
      });
      playInteraction();
      notify('Property Dossier Sent', `Dispatched to ${recipientEmail} and logged in Messages.`, 'success');
      onSent();
      onClose();
    } catch (err) {
      notify('Mail Failed', (err as Error).message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[96] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl bg-[#140E1D] border border-purple-500/30 shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-semibold text-white">
              Send Property Dossier — {property.code}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/15 flex items-center justify-center text-white/75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">
                Recipient Name
              </label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">
                Recipient Email
              </label>
              <input
                type="email"
                required
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">
              Subject
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-1">
              Message
            </label>
            <textarea
              rows={5}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs text-white/70 border border-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="btn-amethyst rounded-xl px-5 py-2 text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60"
            >
              {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Dispatch Mail</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
