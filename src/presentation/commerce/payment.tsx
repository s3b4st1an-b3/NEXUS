"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Landmark,
  LoaderCircle,
  LockKeyhole,
  Smartphone,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { methods, statuses, type Order } from "@/domain/commerce";
import { useCommerce } from "@/presentation/store";
import { Empty, Receipt, statusClass } from "./account";
import { CartItems, Totals } from "./components";

const schema = z.object({
  alias: z
    .string()
    .trim()
    .min(2, "Escribe un alias de prueba de al menos dos caracteres.")
    .max(24, "Usa hasta 24 caracteres."),
  method: z.enum(methods),
  status: z.enum(statuses),
});
type DemoPayment = z.infer<typeof schema>;
const methodIcons = [CreditCard, Landmark, Smartphone, Wallet, Banknote];
const stages = [
  "Comprador",
  "Método",
  "Revisión",
  "Procesamiento",
  "Resultado",
];
const outcomes = {
  Aprobado: ["Pago aprobado.", "Tus títulos ya están en la biblioteca."],
  Rechazado: [
    "Pago rechazado.",
    "Los productos siguen en tu carrito. Puedes probar otro escenario.",
  ],
  Pendiente: [
    "Pago pendiente.",
    "El pedido quedó en el historial. Los títulos se entregan solo al aprobarse.",
  ],
  Cancelado: [
    "Pago cancelado.",
    "El carrito sigue disponible si quieres volver a intentarlo.",
  ],
};

export function Payment() {
  const state = useCommerce();
  const [stage, setStage] = useState(0);
  const [receipt, setReceipt] = useState<Order | null>(null);
  const [issue, setIssue] = useState("");
  const [selectedMethod, setSelectedMethod] =
    useState<DemoPayment["method"]>("Tarjeta");
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useForm<DemoPayment>({
    resolver: zodResolver(schema),
    defaultValues: { alias: "", method: "Tarjeta", status: "Aprobado" },
  });
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    if (stage > 0) heading.current?.focus();
  }, [stage]);

  const submit = (values: DemoPayment) => {
    if (busy.current) return;
    busy.current = true;
    setIssue("");
    setStage(3);
    const items = [...state.snapshot.cart];
    const id = `NX-${crypto.randomUUID()}`;
    timer.current = setTimeout(async () => {
      try {
        const result = await state.purchase({
          ...values,
          id,
          createdAt: new Date().toISOString(),
          items,
        });
        if (!result) {
          setIssue(
            "El carrito cambió durante el pago. Revisa los productos actuales.",
          );
          setStage(2);
          return;
        }
        setReceipt(result.order);
        setStage(4);
      } catch {
        setIssue("La simulación encontró un error. Prueba de nuevo.");
        setStage(2);
      } finally {
        busy.current = false;
      }
    }, 850);
  };

  if (stage === 4 && receipt) {
    const [title, message] = outcomes[receipt.status];
    return (
      <section className="panel payment-result">
        <span className={`status ${statusClass(receipt.status)}`}>
          {receipt.status}
        </span>
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <p>{message}</p>
        <Receipt order={receipt} />
        <div className="field-row">
          <Link
            className="button primary"
            href={receipt.status === "Aprobado" ? "/biblioteca/" : "/carrito/"}
          >
            {receipt.status === "Aprobado"
              ? "Abrir biblioteca"
              : "Volver al carrito"}{" "}
            <ArrowRight size={17} />
          </Link>
          <Link className="button secondary" href="/cuenta/">
            Ver historial
          </Link>
          {receipt.status !== "Aprobado" && (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setReceipt(null);
                setStage(1);
              }}
            >
              Probar otro escenario
            </button>
          )}
        </div>
      </section>
    );
  }
  if (!state.snapshot.cart.length && stage !== 3)
    return (
      <Empty
        title="Tu carrito está vacío."
        text="Agrega un título para iniciar una compra de demostración."
      />
    );

  return (
    <>
      <div className="payment-merchant">
        <div className="payment-brand">
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <div>
            <strong>NEXUS Pay</strong>
            <span>NEXUS — Beyond Gaming</span>
          </div>
        </div>
        <span className="payment-mode">
          <LockKeyhole size={15} aria-hidden="true" /> Modo demostración
        </span>
      </div>
      <p className="payment-warning">
        <LockKeyhole size={19} aria-hidden="true" /> Esta es una pasarela de
        pago simulada. No ingreses información bancaria real. No se realizará
        ningún cobro.
      </p>
      <ol className="payment-stages" aria-label="Progreso del pago">
        {stages.map((label, index) => (
          <li
            key={label}
            className={index <= stage ? "reached" : ""}
            aria-current={index === stage ? "step" : undefined}
          >
            <span>{index < stage ? <Check size={14} /> : index + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="commerce-layout payment-layout">
        <section className="panel payment-step">
          <h2 ref={heading} tabIndex={-1}>
            {stages[stage]}
          </h2>
          {issue && (
            <p className="error" role="alert">
              {issue}
            </p>
          )}
          <form
            onSubmit={(event) => {
              if (stage === 2) {
                void form.handleSubmit(submit)(event);
                return;
              }
              event.preventDefault();
              if (stage === 0)
                void form
                  .trigger("alias", { shouldFocus: true })
                  .then((valid) => {
                    if (valid) setStage(1);
                  });
              if (stage === 1) setStage(2);
            }}
          >
            {stage === 0 && (
              <>
                <label htmlFor="buyer">Alias del comprador</label>
                <div className="field-row">
                  <input
                    id="buyer"
                    autoComplete="off"
                    aria-invalid={!!form.formState.errors.alias}
                    aria-describedby="buyer-hint"
                    {...form.register("alias")}
                    placeholder="Ej. Jugador Nexus"
                  />
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() =>
                      form.setValue("alias", "Jugador Nexus", {
                        shouldValidate: true,
                      })
                    }
                  >
                    Usar alias de prueba
                  </button>
                </div>
                <p
                  id="buyer-hint"
                  className={form.formState.errors.alias ? "error" : "muted"}
                >
                  {form.formState.errors.alias?.message ??
                    "Este alias se utiliza durante la simulación."}
                </p>
              </>
            )}
            {stage === 1 && (
              <>
                <fieldset>
                  <legend>Método de demostración</legend>
                  <div className="payment-options">
                    {methods.map((method, index) => {
                      const Icon = methodIcons[index];
                      return (
                        <label key={method}>
                          <input
                            type="radio"
                            value={method}
                            {...form.register("method", {
                              onChange: () => setSelectedMethod(method),
                            })}
                          />
                          <Icon size={19} />
                          {method}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="payment-instrument">
                  <CreditCard size={22} aria-hidden="true" />
                  <div>
                    <strong>
                      {selectedMethod === "Tarjeta"
                        ? "•••• 4242"
                        : selectedMethod}
                    </strong>
                    <span>
                      {selectedMethod === "Tarjeta"
                        ? "Tarjeta de prueba predefinida"
                        : "Cuenta de prueba predefinida"}
                    </span>
                  </div>
                </div>
                <label>
                  Resultado de prueba
                  <select {...form.register("status")}>
                    {statuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {stage === 2 && (
              <>
                <p>
                  <strong>{form.getValues("alias")}</strong> ·{" "}
                  {form.getValues("method")} de prueba
                </p>
                <CartItems compact />
              </>
            )}
            {stage === 3 && (
              <p className="processing" role="status">
                <LoaderCircle size={22} aria-hidden="true" /> Procesando el
                escenario de demostración…
              </p>
            )}
            {stage < 3 && (
              <div className="step-actions">
                {stage > 0 && (
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setStage(stage - 1)}
                  >
                    <ArrowLeft size={17} /> Atrás
                  </button>
                )}
                <button className="button primary">
                  {stage === 2 ? "Simular pago" : "Continuar"}
                  <ArrowRight size={17} />
                </button>
              </div>
            )}
          </form>
        </section>
        <aside className="panel payment-summary">
          <h2>Resumen del pedido</h2>
          {stage !== 2 && <CartItems compact readOnly />}
          <Totals />
        </aside>
      </div>
    </>
  );
}
