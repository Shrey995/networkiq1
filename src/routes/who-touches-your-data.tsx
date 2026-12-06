import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/who-touches-your-data")({
  head: () => ({
    meta: [
      { title: "Who touches your data | NetworkIQ" },
      {
        name: "description",
        content:
          "Every service that handles your NetworkIQ data, what it can see, and what it can't.",
      },
    ],
  }),
  component: WhoTouchesYourData,
});

// TODO(team): confirm each row against production config before publishing.
// See docs/RECONCILIATION.md items 3-6.
const parties = [
  {
    name: "Your browser",
    role: "Parses your archive, derives your key, encrypts and decrypts.",
    sees: "Everything, in memory on your device.",
    cannot: "Nothing is restricted here; this is where your data is readable.",
  },
  {
    name: "Supabase",
    role: "Sign-in and storage of encrypted records.",
    sees: "Your account email, and encrypted records with their IDs, timestamps and sizes.",
    cannot: "Read the contents of your records. The key is never sent to it.",
  },
  {
    name: "AI gateway and model provider",
    role: "Writes an answer, only when Cloud AI is turned on.",
    sees: "Only the snippets you tick on the review screen for that question.",
    cannot: "See anything you left unticked or any question you did not send.",
  },
  {
    name: "Paddle",
    role: "Payment for paid plans.",
    sees: "Billing details you give it when you subscribe.",
    cannot: "See anything in your vault.",
  },
  {
    name: "Email provider",
    role: "Sends sign-in and password-reset emails.",
    sees: "Your email address and the message it delivers.",
    cannot: "See anything in your vault.",
  },
];

function WhoTouchesYourData() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        Who touches your data
      </h1>
      <p className="mt-4 text-muted-foreground">
        Your archive is encrypted in your browser before it is saved. Here is
        every service involved, what each one can see, and what it can't.
      </p>

      <div className="mt-10 divide-y rounded-lg border">
        {parties.map((p) => (
          <section key={p.name} className="grid gap-1 p-5">
            <h2 className="text-lg font-medium">{p.name}</h2>
            <p>{p.role}</p>
            <p className="text-sm">
              <span className="font-medium">Can see: </span>
              {p.sees}
            </p>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium">Cannot: </span>
              {p.cannot}
            </p>
          </section>
        ))}
      </div>

      <h2 className="mt-12 text-xl font-medium">If you lose your passphrase</h2>
      <p className="mt-2 text-muted-foreground">
        We can't recover it, because we never have it. Download an encrypted
        backup from Settings and keep your passphrase in a password manager.
      </p>

      <p className="mt-12 text-sm text-muted-foreground">
        NetworkIQ works with your LinkedIn data export and is not affiliated
        with LinkedIn.
      </p>
    </main>
  );
}
