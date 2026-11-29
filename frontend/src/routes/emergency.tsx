
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  BadgeAlert,
  Loader2,
  Phone,
  PlusCircle,
  Siren,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { GlassPanel } from "@/components/glass-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  apiTriggerSos,
  type EmergencyContact,
  type SosResult,
} from "@/lib/api-extra";

export const Route = createFileRoute("/emergency")({
  head: () => ({
    meta: [
      { title: "Emergency SOS & Contact Assistance — LifeGuard AI" },
      {
        name: "description",
        content:
          "Manage personal emergency contacts, make calls and access emergency hotlines.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EmergencyPage,
});

const CONTACTS_KEY = "lifeguard.contacts";

const HOTLINES = [
  { label: "Ambulance", number: "108" },
  { label: "National Emergency Number", number: "112" },
];

function EmergencyPage() {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sos, setSos] = useState<SosResult | null>(null);

  // LOAD SAVED CONTACTS
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONTACTS_KEY);

      if (raw) {
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          setContacts(parsed);
        }
      }
    } catch {
      toast.error("Unable to load saved emergency contacts.");
    }
  }, []);

  // SAVE CONTACTS
  function persist(next: EmergencyContact[]) {
    try {
      window.localStorage.setItem(
        CONTACTS_KEY,
        JSON.stringify(next)
      );

      setContacts(next);
    } catch {
      toast.error("Unable to save contacts. Please check browser storage.");
    }
  }

  // ADD CONTACT
  function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !phone.trim()) {
      toast.error("Name and phone number are required.");
      return;
    }

    const digits = phone.replace(/\D/g, "");

    if (digits.length < 7 || digits.length > 15) {
      toast.error("Please enter a valid phone number.");
      return;
    }

    const newContact: EmergencyContact = {
      id: `ec_${Date.now().toString(36)}`,
      name: name.trim().slice(0, 60),
      relation: relation.trim().slice(0, 40) || "Contact",
      phone: phone.trim().slice(0, 24),
    };

    persist([...contacts, newContact]);

    setName("");
    setRelation("");
    setPhone("");

    toast.success("Emergency contact added successfully.");
  }

  // DELETE CONTACT
  function deleteContact(id: string) {
    const updatedContacts = contacts.filter(
      (contact) => contact.id !== id
    );

    persist(updatedContacts);
    toast.success("Contact removed successfully.");
  }

  // MAKE PHONE CALL
  function callContact(number: string) {
    window.location.href = `tel:${number.replace(/[^\d+]/g, "")}`;
  }

  // TRIGGER SOS
  async function triggerSos() {
    if (contacts.length === 0) {
      toast.error("Please add at least one emergency contact.");
      return;
    }

    setSending(true);

    try {
      const response = await apiTriggerSos(contacts, note);

      setSos(response);
      toast.success("SOS request submitted.");
    } catch {
      toast.error(
        "SOS failed. Please call your local emergency number directly."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell
      title="Emergency SOS & Contact Assistance"
      description="Manage your emergency contacts and quickly call them when needed."
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">

        {/* LEFT SIDE */}
        <div className="space-y-6">

          {/* SOS SECTION */}
          <GlassPanel className="p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-2xl bg-destructive/12 text-destructive">
                <Siren className="size-5" />
              </span>

              <div>
                <h2 className="text-xl font-bold">One-tap SOS</h2>

                <p className="text-sm text-muted-foreground">
                  {contacts.length} emergency contact
                  {contacts.length === 1 ? "" : "s"} saved.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <Label htmlFor="sos-note">
                Situation note (optional)
              </Label>

              <Textarea
                id="sos-note"
                rows={3}
                maxLength={400}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Describe your emergency situation..."
              />
            </div>

            <Button
              onClick={() => void triggerSos()}
              disabled={sending}
              className="mt-5 w-full rounded-2xl bg-destructive py-7 text-base font-bold text-destructive-foreground shadow-lg hover:opacity-90"
            >
              {sending ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  Sending SOS...
                </>
              ) : (
                <>
                  <BadgeAlert className="size-5" />
                  Send Emergency SOS
                </>
              )}
            </Button>

            {sos && (
              <div className="mt-5 rounded-2xl border border-destructive/30 bg-destructive/8 p-4">
                <p className="text-sm font-semibold">
                  SOS {sos.id} submitted · ETA {sos.eta}
                </p>

                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {sos.notified.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* OFFICIAL EMERGENCY HOTLINES */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {HOTLINES.map((hotline) => (
                <a
                  key={hotline.number}
                  href={`tel:${hotline.number}`}
                  className="rounded-xl border border-border/70 bg-background/45 px-4 py-3 transition-colors hover:border-destructive/40"
                >
                  <span className="block text-xs text-muted-foreground">
                    {hotline.label}
                  </span>

                  <span className="mt-1 flex items-center gap-2 text-lg font-bold">
                    <Phone className="size-4" />
                    {hotline.number}
                  </span>
                </a>
              ))}
            </div>
          </GlassPanel>

          {/* PERSONAL CONTACT CALLING SECTION */}
          <GlassPanel className="p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <Users className="size-5" />
              </span>

              <div>
                <h2 className="text-xl font-bold">
                  Call Your Emergency Contacts
                </h2>

                <p className="text-sm text-muted-foreground">
                  Quickly contact your saved family members and friends.
                </p>
              </div>
            </div>

            {contacts.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-border p-6 text-center">
                <Users className="mx-auto size-9 text-muted-foreground" />

                <p className="mt-3 font-semibold">
                  No emergency contacts added
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Add your contacts using the form on the right.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {contacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/45 p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {contact.name}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {contact.relation}
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {contact.phone}
                      </p>
                    </div>

                    <Button
                      type="button"
                      onClick={() => callContact(contact.phone)}
                      className="rounded-full"
                    >
                      <Phone className="size-4" />
                      Call
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </GlassPanel>
        </div>

        {/* RIGHT SIDE - CONTACT MANAGEMENT */}
        <GlassPanel className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <PlusCircle className="size-5" />
            </span>

            <div>
              <h2 className="text-xl font-bold">
                Emergency Contacts
              </h2>

              <p className="text-sm text-muted-foreground">
                Add your trusted people.
              </p>
            </div>
          </div>

          {/* ADD CONTACT FORM */}
          <form onSubmit={addContact} className="mt-5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ec-name">Contact Name *</Label>

              <Input
                id="ec-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter name"
                maxLength={60}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ec-relation">
                Relationship
              </Label>

              <Input
                id="ec-relation"
                value={relation}
                onChange={(event) => setRelation(event.target.value)}
                placeholder="Example: Father, Mother, Friend"
                maxLength={40}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ec-phone">Phone Number *</Label>

              <Input
                id="ec-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Enter phone number with country code"
                maxLength={24}
                required
              />
            </div>

            <Button
              type="submit"
              variant="outline"
              className="w-full rounded-xl"
            >
              <PlusCircle className="size-4" />
              Add Emergency Contact
            </Button>
          </form>

          {/* SAVED CONTACTS */}
          <div className="mt-7">
            <h3 className="font-semibold">
              Saved Contacts ({contacts.length})
            </h3>

            {contacts.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No contacts yet. Add your first emergency contact above.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {contacts.map((contact) => (
                  <li
                    key={contact.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/45 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {contact.name}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        {contact.relation}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        {contact.phone}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${contact.name}`}
                      onClick={() => deleteContact(contact.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
