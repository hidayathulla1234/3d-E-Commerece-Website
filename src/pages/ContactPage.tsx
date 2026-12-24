import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Mail, Send } from 'lucide-react';
import { z } from 'zod';
import { SEO } from '@/components/seo/SEO';
import { submitContactApi } from '@/lib/api/commerce';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  subject: z.string().trim().min(2, 'Subject is required').max(140),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const parsed = contactFormSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        const k = String(i.path[0] ?? 'form');
        if (!next[k]) next[k] = i.message;
      });
      setErrors(next);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await submitContactApi(parsed.data);
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO
        title="Contact Studio"
        path="/contact"
        description="Get in touch with ATELIER Studio for product questions, orders, and support."
      />
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20 lg:px-8 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary">
            Support
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
            Contact Studio
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Questions about dimensions, finishes, or an active order? Send us a note and our
            team will respond promptly.
          </p>
        </div>

        <div className="rounded-[2rem] border border-border bg-surface p-6 shadow-studio sm:p-8">
          {sent ? (
            <div className="py-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-success-subtle text-success">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-semibold text-foreground">Message received</h2>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Thank you for reaching out. Your note has been logged securely for our studio
                support team.
              </p>
              <Button variant="outline" size="sm" onClick={() => setSent(false)}>
                Send Another Message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-xs text-danger"
                >
                  {serverError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name">Name</Label>
                  <Input
                    id="contact-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                  />
                  {errors.name && <p className="text-xs text-danger">{errors.name}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-email">Email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                  {errors.email && <p className="text-xs text-danger">{errors.email}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-subject">Subject</Label>
                <Input
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Order inquiry or studio question"
                />
                {errors.subject && <p className="text-xs text-danger">{errors.subject}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-message">Message</Label>
                <Textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details so we can help..."
                />
                {errors.message && <p className="text-xs text-danger">{errors.message}</p>}
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-tertiary">
                  <Mail className="h-3.5 w-3.5" />
                  Rate-limited &amp; Zod-validated
                </span>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send Message
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
