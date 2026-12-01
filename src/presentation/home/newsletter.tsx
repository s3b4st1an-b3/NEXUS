"use client";

import { ArrowRight } from "lucide-react";
import { useCommerce } from "@/presentation/store";

export function Newsletter() {
  const active = useCommerce((state) => state.snapshot.profile.newsletter);
  const update = useCommerce((state) => state.updateProfile);
  return (
    <div className="newsletter">
      <div>
        <p className="eyebrow">Newsletter de demostración</p>
        <h2>SEÑAL NEXUS.</h2>
        <p>
          Guarda tu preferencia en este navegador. El registro no envía correos.
        </p>
      </div>
      {active ? (
        <button
          className="button secondary"
          type="button"
          onClick={() => update({ newsletter: false })}
        >
          Desactivar suscripción
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            update({ newsletter: true });
          }}
        >
          <label htmlFor="newsletter-email" className="sr-only">
            Correo electrónico de prueba
          </label>
          <div className="field-row">
            <input
              id="newsletter-email"
              type="email"
              placeholder="correo@ejemplo.com"
              required
            />
            <button className="button primary">
              Suscribirme <ArrowRight size={17} />
            </button>
          </div>
        </form>
      )}
      <span className="sr-only" role="status">
        {active ? "Preferencia de suscripción activada." : ""}
      </span>
    </div>
  );
}
