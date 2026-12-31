"use client";
export function PictureInput() {
  return <label>Picture (JPG, PNG or WebP, under 2 MB)<input name="picture" type="file" accept="image/jpeg,image/png,image/webp"
    onChange={(e) => { const f = e.target.files?.[0]; e.target.setCustomValidity(f && f.size > 2_000_000 ? "Choose a picture under 2 MB." : ""); e.target.reportValidity(); }} /></label>;
}
