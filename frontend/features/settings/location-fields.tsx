import { Field } from "../../components/forms/field";

export type OfficeLocation = { label: string; address: string; href?: string };

export function LocationFields({ locations, onChange }: {
  locations: OfficeLocation[];
  onChange: (locations: OfficeLocation[]) => void;
}) {
  const update = (index: number, location: OfficeLocation) =>
    onChange(locations.map((item, position) => index === position ? location : item));
  return (
    <fieldset className="min-w-0 space-y-3 rounded-lg border p-3">
      <legend className="px-1 font-semibold">Ubicaciones</legend>
      {locations.map((item, index) => (
        <div key={index} className="space-y-2 border-b pb-3">
          <Field id={`office-label-${index}`} label={`Nombre de la sede ${index + 1}`} value={item.label} required maxLength={120}
            onChange={(event) => update(index, { ...item, label: event.target.value })} />
          <Field id={`office-address-${index}`} label={`Dirección ${index + 1}`} value={item.address} required maxLength={250}
            onChange={(event) => update(index, { ...item, address: event.target.value })} />
          <Field id={`office-map-${index}`} label={`Enlace al mapa ${index + 1} (opcional)`} type="url" value={item.href ?? ""} maxLength={1800}
            onChange={(event) => update(index, { ...item, href: event.target.value.trim() || undefined })} />
          <button type="button" className="min-h-touch rounded-lg border px-3"
            onClick={() => onChange(locations.filter((_, position) => position !== index))}>Quitar sede {index + 1}</button>
        </div>
      ))}
      <button type="button" className="min-h-touch rounded-lg border px-3" disabled={locations.length >= 12}
        onClick={() => onChange([...locations, { label: "", address: "" }])}>Agregar sede</button>
    </fieldset>
  );
}
