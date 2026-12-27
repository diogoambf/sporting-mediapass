import { ArrowLeft, ArrowRight, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { L, dateTime } from "./i18n";
import { CARDS, MEDIA, ROLES, areaFor, card, media, role, roleHint } from "./labels";
import { Pass } from "./Pass";
import { toPortrait } from "./photo";
import { dayState, deleteMember, myRequests, isLive, register, saveDraft, updateProfile, useData } from "./store";
import type { CardType, MediaType, Profile } from "./types";
import { Field, Portrait } from "./ui";

const EMPTY: Profile = { name: "", email: "", phone: "", outlet: "", mediaType: "newspaper", role: "writer", cardType: "ccpj", cardNumber: "" };
type Errors = Partial<Record<keyof Profile | "accepted", string>>;
const need = () => L("Preencha este campo", "Fill in this field");

function checkBasics(p: Profile): Errors {
  const e: Errors = {};
  for (const k of ["name", "phone", "outlet"] as const) if (!p[k].trim()) e[k] = need();
  if (!/^\S+@\S+\.\S+$/.test(p.email.trim())) e.email = L("Escreva um email válido, como nome@jornal.pt", "Enter a valid email, like name@paper.com");
  return e;
}
const checkCard = (p: Profile): Errors => (p.cardType !== "letter" && !p.cardNumber.trim() ? { cardNumber: need() } : {});

type Edit = { p: Profile; set: (change: Partial<Profile>) => void; errors: Errors };
function BasicFields({ p, set, errors }: Edit) {
  const text = (k: "name" | "email" | "phone" | "outlet", autoComplete: string) =>
    ({ value: p[k], onChange: (e: ChangeEvent<HTMLInputElement>) => set({ [k]: e.target.value }), "aria-invalid": !!errors[k], maxLength: 120, autoComplete });
  return (
    <div className="grid">
      <Field label={L("Nome completo", "Full name")} error={errors.name}><input {...text("name", "name")} /></Field>
      <Field label={L("Órgão de comunicação", "Media outlet")} error={errors.outlet}><input {...text("outlet", "organization")} /></Field>
      <Field label="Email" error={errors.email}><input type="email" {...text("email", "email")} /></Field>
      <Field label={L("Telemóvel", "Mobile phone")} error={errors.phone}><input type="tel" {...text("phone", "tel")} /></Field>
      <Field label={L("Tipo de meio", "Type of media")}><select value={p.mediaType} onChange={(e) => set({ mediaType: e.target.value as MediaType })}>{MEDIA.map((m) => <option key={m} value={m}>{media(m)}</option>)}</select></Field>
    </div>
  );
}
const RoleFields = ({ p, set }: Edit) => (
  <div className="choices roles">
    {ROLES.map((r) => (
      <label key={r} className="choice"><input type="radio" name="role" checked={p.role === r} onChange={() => set({ role: r })} /><span><strong>{role(r)}</strong>{roleHint(r)}</span></label>
    ))}
  </div>
);
function CredentialFields({ p, set, errors }: Edit) {
  const [photoError, setPhotoError] = useState("");
  async function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same file can be picked again
    if (!file) return;
    try { set({ photo: await toPortrait(file) }); setPhotoError(""); }
    catch { setPhotoError(L("Não foi possível abrir esta imagem. Experimente um JPEG ou PNG", "This image could not be opened. Try a JPEG or PNG")); }
  }
  return (
    <div className="credentials">
      <div className="upload">
        <Portrait name={p.name} photo={p.photo} />
        <div>
          <strong>{L("Fotografia para o passe", "Photo for the pass")}</strong>
          <p className="hint">{L("De frente, só a cara e os ombros. Pode ficar para depois", "Facing forward, head and shoulders. You can add it later")}</p>
          <div className="row-actions">
            <label className="btn small"><Upload size={18} strokeWidth={1.5} aria-hidden />{p.photo ? L("Trocar fotografia", "Change photo") : L("Escolher fotografia", "Choose photo")}<input className="file" type="file" accept="image/*" onChange={pickPhoto} /></label>
            {p.photo && <button type="button" className="link" onClick={() => set({ photo: undefined })}>{L("Remover fotografia", "Remove photo")}</button>}
          </div>
          {photoError && <p className="error" role="alert">{photoError}</p>}
        </div>
      </div>
      <div className="grid">
        <Field label={L("Identificação profissional", "Professional ID")}><select value={p.cardType} onChange={(e) => set({ cardType: e.target.value as CardType })}>{CARDS.map((c) => <option key={c} value={c}>{card(c)}</option>)}</select></Field>
        {p.cardType !== "letter" && <Field label={L("Número do cartão", "Card number")} error={errors.cardNumber}><input value={p.cardNumber} maxLength={60} aria-invalid={!!errors.cardNumber} onChange={(e) => set({ cardNumber: e.target.value })} /></Field>}
      </div>
      <div>
        <strong>{p.cardType === "letter" ? L("Carta do órgão de comunicação", "Letter from the outlet") : L("Cópia do cartão", "Copy of the card")}</strong>
        <p className="hint">{L("Nesta demonstração só fica guardado o nome do ficheiro. Não use documentos reais", "This demo keeps only the file name. Do not use real documents")}</p>
        <div className="row-actions">
          <label className="btn small"><Upload size={18} strokeWidth={1.5} aria-hidden />{L("Escolher ficheiro", "Choose file")}<input className="file" type="file" accept="image/*,.pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) set({ document: f.name.slice(0, 120) }); e.target.value = ""; }} /></label>
          {p.document && <><span className="filename">{p.document}</span><button type="button" className="link" onClick={() => set({ document: undefined })}>{L("Remover ficheiro", "Remove file")}</button></>}
        </div>
      </div>
    </div>
  );
}
const terms = () => [
  L("O passe é pessoal e só serve para trabalhar nos jogos do dia aprovado.", "The pass is personal and only for working at the games on the approved day."),
  L("Leve um documento de identificação e o cartão profissional. O staff pode pedi-los à entrada.", "Bring an ID document and your press card. Staff may ask for them at the entrance."),
  L("Trabalhe só na área indicada no passe e siga as instruções do staff.", "Work only in the area shown on your pass and follow staff instructions."),
  L("Se não puder ir, retire o pedido para libertar o lugar.", "If you can't come, withdraw your request to free the place."),
  L("O Sporting usa os seus dados só para tratar das acreditações. Pode corrigi-los ou apagá-los no seu perfil.", "Sporting uses your details only to handle accreditation. You can correct or delete them in your profile."),
];

const focusFirstError = (form: HTMLFormElement | null) =>
  requestAnimationFrame(() => form?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());

export function Register({ dayId }: { dayId?: string }) {
  const data = useData();
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(data.draft?.step ?? 0);
  const [p, setP] = useState<Profile>(data.draft?.values ?? EMPTY);
  const [accepted, setAccepted] = useState(data.draft?.accepted ?? false);
  const [errors, setErrors] = useState<Errors>({});
  const moved = useRef(false);
  useEffect(() => { if (moved.current) { title.current?.focus({ preventScroll: true }); scrollTo(0, 0); } }, [step]);
  // Kept as they type, so a reload or a closed tab doesn't lose it.
  useEffect(() => {
    if (p === EMPTY) return;
    const timer = setTimeout(() => saveDraft({ step, values: p, accepted }), 300);
    return () => clearTimeout(timer);
  }, [step, p, accepted]);
  const set = (change: Partial<Profile>) => {
    setP((x) => ({ ...x, ...change }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(change).map((k) => [k, undefined])) }));
  };
  const edit = { p, set, errors };
  const preview = data.days.find((d) => d.id === dayId) ?? data.days.find((d) => dayState(d) === "open") ?? data.days[0];

  const steps: { name: string; title: string; body: ReactNode; check: () => Errors }[] = [
    { name: L("Dados", "Details"), title: L("Os seus dados", "Your details"), check: () => checkBasics(p), body: <BasicFields {...edit} /> },
    { name: L("Função", "Role"), title: L("O que vai fazer nos jogos", "What you do at the games"), check: () => ({}), body: <RoleFields {...edit} /> },
    { name: L("Termos", "Terms"), title: L("Termos e condições", "Terms and conditions"),
      check: () => (accepted ? {} : { accepted: L("Aceite os termos para continuar", "Accept the terms to continue") }),
      body: <>
        <ol className="terms">{terms().map((t) => <li key={t}>{t}</li>)}</ol>
        <p className="hint">{L("Texto provisório, ainda por aprovar pelo clube", "Draft text, not yet approved by the club")}</p>
        <label className="check accept"><input type="checkbox" checked={accepted} aria-invalid={!!errors.accepted} onChange={(e) => { setAccepted(e.target.checked); setErrors({}); }} />{L("Li e aceito os termos e condições", "I have read and accept the terms and conditions")}</label>
        {errors.accepted && <p className="error" role="alert">{errors.accepted}</p>}
      </> },
    { name: L("Foto e cartão", "Photo and card"), title: L("Fotografia e cartão profissional", "Photo and press card"), check: () => checkCard(p),
      body: <div className="with-pass"><CredentialFields {...edit} />
        {preview && <figure><Pass day={preview} app={{ ...p, name: p.name || "–", category: areaFor(p.role), pressConference: false, mixedZone: false }} /><figcaption className="hint">{L("Assim fica o seu passe, depois de um pedido aprovado", "Your pass will look like this once a request is approved")}</figcaption></figure>}</div> },
  ];
  const last = step === steps.length - 1;
  function go(to: number) { moved.current = true; setErrors({}); setStep(to); }
  function next(e: FormEvent) {
    e.preventDefault();
    const found = steps[step].check();
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(form.current);
    if (!last) return go(step + 1);
    register(p);
    location.hash = dayId ? `#/apply/${dayId}` : "#/me";
  }
  return (
    <main className={`narrow${last ? " wide" : ""}`}>
      <ol className="steps" aria-label={L("Passos do registo", "Registration steps")}>
        {steps.map((s, i) => <li key={s.name} className={i <= step ? "done" : ""} aria-current={i === step ? "step" : undefined}>{s.name}</li>)}
      </ol>
      <p className="lead">{L("Passo", "Step")} {step + 1} {L("de", "of")} {steps.length}</p>
      <h1 ref={title} tabIndex={-1}>{steps[step].title}</h1>
      <form ref={form} className="step" onSubmit={next} noValidate>
        {steps[step].body}
        <div className="step-actions">
          {step > 0 && <button type="button" className="btn" onClick={() => go(step - 1)}><ArrowLeft size={18} strokeWidth={1.5} aria-hidden />{L("Voltar", "Back")}</button>}
          <button className="btn green">{last ? L("Concluir registo", "Finish registration") : L("Continuar", "Continue")}{!last && <ArrowRight size={18} strokeWidth={1.5} aria-hidden />}</button>
        </div>
      </form>
    </main>
  );
}

export function ProfilePage() {
  const data = useData();
  const member = data.member!;
  const form = useRef<HTMLFormElement>(null);
  const [p, setP] = useState<Profile>(member);
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);
  const [sure, setSure] = useState(false);
  const set = (change: Partial<Profile>) => { setP((x) => ({ ...x, ...change })); setErrors({}); setSaved(false); };
  const edit = { p, set, errors };
  const live = myRequests(data).filter(isLive).length;
  function save(e: FormEvent) {
    e.preventDefault();
    const found = { ...checkBasics(p), ...checkCard(p) };
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(form.current);
    const { name, email, phone, outlet, mediaType, role, cardType, cardNumber, photo, document } = p;
    updateProfile({ name, email, phone, outlet, mediaType, role, cardType, cardNumber, photo, document });
    setSaved(true);
  }
  return (
    <main className="narrow">
      <a className="link back" href="#/me"><ArrowLeft size={18} strokeWidth={1.5} aria-hidden />{L("A minha área", "My area")}</a>
      <h1>{L("O meu perfil", "My profile")}</h1>
      <p className="lead">{L("As alterações chegam aos pedidos por decidir. Os passes já aprovados ficam como estão.", "Changes reach requests still to be decided. Passes already approved stay as they are.")}</p>
      <form ref={form} onSubmit={save} noValidate>
        <fieldset><legend>{L("Dados", "Details")}</legend><BasicFields {...edit} /></fieldset>
        <fieldset><legend>{L("Função", "Role")}</legend><RoleFields {...edit} /></fieldset>
        <fieldset><legend>{L("Fotografia e cartão profissional", "Photo and press card")}</legend><CredentialFields {...edit} /></fieldset>
        <div className="step-actions"><button className="btn green">{L("Guardar alterações", "Save changes")}</button><span role="status">{saved && L("Alterações guardadas", "Changes saved")}</span></div>
      </form>
      <section className="leave">
        <p className="hint">{L("Termos aceites em", "Terms accepted on")} {dateTime(member.termsAt)}</p>
        {sure ? <div className="row-actions"><span>{L("Apaga o perfil", "Deletes your profile")}{live > 0 && L(" e retira os seus pedidos ativos", " and withdraws your active requests")}</span>
          <button className="btn small danger" onClick={() => { deleteMember(); location.hash = "#/"; }}>{L("Apagar", "Delete")}</button><button className="btn small" onClick={() => setSure(false)}>{L("Manter", "Keep")}</button></div>
          : <button className="link" onClick={() => setSure(true)}>{L("Apagar o meu registo", "Delete my registration")}</button>}
      </section>
    </main>
  );
}
