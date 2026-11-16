import {
  CustomPricingCheckedControl,
  CustomPricingProvider,
  CustomPricingQuantityControl,
  CustomPricingTotalControl,
} from './custom-pricing';

const planes = [
  { id: 'basico', nombre: 'Básico', precio: 9 },
  { id: 'pro', nombre: 'Pro', precio: 29 },
  { id: 'empresa', nombre: 'Empresa', precio: 79 },
];

export default function CustomPricingDemo() {
  return (
    <CustomPricingProvider>
      <div className="w-[380px] space-y-5 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm">
        <h3 className="text-lg font-semibold">Calcula tu plan</h3>
        <div className="grid grid-cols-3 gap-2">
          {planes.map((p, i) => (
            <CustomPricingCheckedControl
              key={p.id}
              id={p.id}
              group="plan"
              type="radio"
              price={p.precio}
              defaultChecked={i === 1}
              render={({ checked, toggleChecked }) => (
                <button
                  type="button"
                  onClick={() => toggleChecked(p.id)}
                  className={`rounded-lg border px-2 py-3 text-sm transition-colors ${checked ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                >
                  <div className="font-medium">{p.nombre}</div>
                  <div className="text-xs opacity-80">{p.precio} €/mes</div>
                </button>
              )}
            />
          ))}
        </div>
        <CustomPricingQuantityControl
          id="usuarios"
          unitPrice={5}
          defaultValue={3}
          render={({ quantity, subtotal, handleChange }) => (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Usuarios adicionales: {quantity}</span>
                <span className="text-muted-foreground">+{subtotal} €</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={quantity}
                onChange={(e) => handleChange([Number(e.target.value)])}
                className="w-full accent-primary"
              />
            </div>
          )}
        />
        <CustomPricingCheckedControl
          id="soporte"
          type="checkbox"
          price={15}
          render={({ checked, toggleChecked }) => (
            <label className="flex cursor-pointer items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <input type="checkbox" checked={checked} onChange={() => toggleChecked('soporte')} className="accent-primary" />
                Soporte prioritario
              </span>
              <span className="text-muted-foreground">+15 €</span>
            </label>
          )}
        />
        <div className="flex items-baseline justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">Total mensual</span>
          <CustomPricingTotalControl render={({ total }) => <span className="text-2xl font-bold">{total} €</span>} />
        </div>
      </div>
    </CustomPricingProvider>
  );
}
