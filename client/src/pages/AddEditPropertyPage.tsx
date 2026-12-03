import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Lock,
  MapPin,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { LeafletMap } from "../components/LeafletMap";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { generateAiListingDescription } from "../lib/formatters";
import type { PhotoItem } from "../types/propsaathi";

const AMENITY_OPTIONS = [
  "JDA Approved",
  "Covered Parking",
  "Corner Unit",
  "Lift",
  "Gated Society",
  "Modular Kitchen",
  "24x7 Water",
  "Power Backup",
  "Private Garden",
  "80 ft Road",
];

export function AddEditPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { localities, darkMode, notify } = useApp();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [listingType, setListingType] = useState<"SALE" | "RENT">("SALE");
  const [propertyType, setPropertyType] = useState("APARTMENT");
  const [priceInr, setPriceInr] = useState("7500000");
  const [areaSqFt, setAreaSqFt] = useState("1480");
  const [areaUnit, setAreaUnit] = useState<"sq ft" | "sq yd" | "sq m">("sq ft");
  const [bedrooms, setBedrooms] = useState("3");
  const [bathrooms, setBathrooms] = useState("3");
  const [furnishing, setFurnishing] = useState("SEMI_FURNISHED");
  const [amenities, setAmenities] = useState<string[]>(["Covered Parking"]);
  const [locality, setLocality] = useState("Hathoj");
  const [city, setCity] = useState("Jaipur");
  const [addressLine, setAddressLine] = useState("");
  const [latitude, setLatitude] = useState(26.9536);
  const [longitude, setLongitude] = useState(75.7024);
  const [locationPrivacy, setLocationPrivacy] = useState<"EXACT" | "APPROXIMATE">(
    "EXACT",
  );
  const [availability, setAvailability] = useState("AVAILABLE");
  const [allowOnwardShare, setAllowOnwardShare] = useState(true);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);

  // Private vault fields
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [acquisitionSource, setAcquisitionSource] = useState("");
  const [minAcceptableInr, setMinAcceptableInr] = useState("");
  const [negotiationNotes, setNegotiationNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  useEffect(() => {
    if (!id) return;
    api
      .getProperty(id)
      .then(({ property }) => {
        if (!property.canEdit) {
          notify("Only the original listing agent can edit this property", "error");
          navigate(`/properties/${id}`);
          return;
        }
        setTitle(property.title);
        setDescription(property.description);
        setListingType(property.listingType);
        setPropertyType(property.propertyType);
        setPriceInr(String(property.priceInr));
        setAreaSqFt(String(property.areaSqFt));
        setAreaUnit(property.areaUnit);
        setBedrooms(property.bedrooms !== null ? String(property.bedrooms) : "");
        setBathrooms(property.bathrooms !== null ? String(property.bathrooms) : "");
        setFurnishing(property.furnishing || "");
        setAmenities(property.amenities);
        setLocality(property.locality);
        setCity(property.city);
        setAddressLine(property.addressLine || "");
        setLatitude(property.latitude);
        setLongitude(property.longitude);
        setLocationPrivacy(property.locationPrivacy);
        setAvailability(property.availability);
        setAllowOnwardShare(property.allowOnwardShare);
        setPhotos(property.photos);
        if (property.privateDetails) {
          setOwnerName(property.privateDetails.ownerName || "");
          setOwnerPhone(property.privateDetails.ownerPhone || "");
          setAcquisitionSource(property.privateDetails.acquisitionSource || "");
          setMinAcceptableInr(
            property.privateDetails.minAcceptableInr
              ? String(property.privateDetails.minAcceptableInr)
              : "",
          );
          setNegotiationNotes(property.privateDetails.negotiationNotes || "");
          setInternalNotes(property.privateDetails.internalNotes || "");
        }
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : "Failed to load", "error");
        navigate("/");
      })
      .finally(() => setLoading(false));
  }, [id, navigate, notify]);

  const handleLocalityChange = (locName: string) => {
    setLocality(locName);
    const preset = localities.find(
      (l) => l.name.toLowerCase() === locName.toLowerCase(),
    );
    if (preset) {
      setLatitude(preset.latitude);
      setLongitude(preset.longitude);
      setCity(preset.city);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const files = Array.from(fileList);
      const { photos: uploaded } = await api.uploadPhotos(files, id);
      setPhotos((prev) => [...prev, ...uploaded]);
      notify(`Uploaded ${uploaded.length} photo(s) to local storage`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateAiCopy = () => {
    const generated = generateAiListingDescription({
      title: title || `${bedrooms || 3} BHK in ${locality}`,
      propertyType,
      listingType,
      bedrooms: bedrooms ? Number(bedrooms) : null,
      areaSqFt: Number(areaSqFt) || 1200,
      areaUnit,
      locality,
      city,
      furnishing: furnishing || null,
    });
    setDescription(generated);
    notify("Generated polished property description", "info");
  };

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        listingType,
        propertyType,
        priceInr: Number(priceInr),
        areaSqFt: Number(areaSqFt),
        areaUnit,
        bedrooms: bedrooms === "" ? null : Number(bedrooms),
        bathrooms: bathrooms === "" ? null : Number(bathrooms),
        furnishing: furnishing || null,
        amenities,
        locality,
        city,
        addressLine: addressLine || null,
        latitude,
        longitude,
        locationPrivacy,
        availability,
        allowOnwardShare,
        photos,
        privateDetails: {
          ownerName: ownerName || null,
          ownerPhone: ownerPhone || null,
          acquisitionSource: acquisitionSource || null,
          minAcceptableInr: minAcceptableInr ? Number(minAcceptableInr) : null,
          negotiationNotes: negotiationNotes || null,
          internalNotes: internalNotes || null,
        },
      };

      const res = isEdit && id
        ? await api.updateProperty(id, payload)
        : await api.createProperty(payload);

      notify(
        isEdit ? "Property updated across active shares" : "Property added to your inventory",
        "success",
      );
      navigate(`/properties/${res.property.id}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save property", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-white p-8" />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            {isEdit ? "Edit Listing" : "Grow Your Inventory"}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {isEdit ? "Update property record" : "Add a property"}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Property Details */}
        <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Property details
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Property title
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Hathoj Enclave 3 BHK Villa"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Property type
              </label>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="APARTMENT">Apartment</option>
                <option value="VILLA">Villa</option>
                <option value="INDEPENDENT_HOUSE">Independent House</option>
                <option value="PLOT">Plot / Land</option>
                <option value="COMMERCIAL">Commercial</option>
                <option value="STUDIO">Studio</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Listing type
              </label>
              <select
                value={listingType}
                onChange={(e) =>
                  setListingType(e.target.value as "SALE" | "RENT")
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="SALE">For sale</option>
                <option value="RENT">For rent</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Availability
              </label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="AVAILABLE">Available</option>
                <option value="UNDER_OFFER">Under Offer</option>
                <option value="SOLD">Sold</option>
                <option value="RENTED">Rented</option>
                <option value="WITHDRAWN">Withdrawn</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Asking price (₹ INR)
              </label>
              <input
                required
                type="number"
                min={1000}
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Area ({areaUnit})
              </label>
              <div className="flex gap-1.5">
                <input
                  required
                  type="number"
                  min={50}
                  value={areaSqFt}
                  onChange={(e) => setAreaSqFt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <select
                  value={areaUnit}
                  onChange={(e) =>
                    setAreaUnit(e.target.value as "sq ft" | "sq yd" | "sq m")
                  }
                  className="rounded-xl border border-slate-200 px-2 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="sq ft">sq ft</option>
                  <option value="sq yd">sq yd</option>
                  <option value="sq m">sq m</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Bedrooms
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                placeholder="e.g. 3"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Furnishing
              </label>
              <select
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">Not specified</option>
                <option value="UNFURNISHED">Unfurnished</option>
                <option value="SEMI_FURNISHED">Semi-Furnished</option>
                <option value="FURNISHED">Furnished</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Description
              </label>
              <button
                type="button"
                onClick={handleGenerateAiCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700 hover:bg-teal-100 dark:bg-teal-950 dark:text-teal-300"
              >
                <Sparkles className="h-3 w-3" />
                AI Write Description
              </button>
            </div>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What makes this property a strong fit?"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((item) => {
                const active = amenities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAmenity(item)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Map Pin Picker & Location Privacy */}
        <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <MapPin className="h-4 w-4 text-teal-600" />
              Location & Map Pin
            </h2>
            <span className="text-xs font-mono text-slate-500">
              {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Locality (Centers map pin)
              </label>
              <select
                value={locality}
                onChange={(e) => handleLocalityChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {localities.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Exact address (optional)
              </label>
              <input
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Plot / Tower / Road"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Location privacy for shares
              </label>
              <select
                value={locationPrivacy}
                onChange={(e) =>
                  setLocationPrivacy(e.target.value as "EXACT" | "APPROXIMATE")
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="EXACT">Show Exact Pin</option>
                <option value="APPROXIMATE">Approximate Locality Only</option>
              </select>
            </div>
          </div>

          <LeafletMap
            properties={[]}
            centerLat={latitude}
            centerLng={longitude}
            centerLabel="Selected Property Pin"
            radiusKm={null}
            pickPinMode
            onMapClick={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
            darkMode={darkMode}
            heightClass="h-64"
          />

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={allowOnwardShare}
              onChange={(e) => setAllowOnwardShare(e.target.checked)}
              className="accent-teal-600"
            />
            Allow receiving agents (B) to onward-share this listing with other verified brokers (C)
          </label>
        </section>

        {/* Local Photo Upload */}
        <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Property photos (saved locally)
            </h2>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-600">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Photos"}
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>

          {photos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700">
              Upload one or more photos (JPG, PNG, WebP). Photos are stored locally and served only to authorized agents & active share links.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || "Property"}
                    className="h-28 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                    }
                    className="absolute right-1.5 top-1.5 rounded-lg bg-slate-900/75 p-1 text-white opacity-0 transition group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Private Information Vault */}
        <section className="space-y-4 rounded-3xl border border-amber-200 bg-amber-50/50 p-6 dark:border-amber-900/60 dark:bg-amber-950/20">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Private information
            </h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-900 dark:text-amber-200">
              Only you
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Strictly stripped by the server for receiving agents, customer links, link previews, and Customer Presentation Mode.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Real estate owner name"
              className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm dark:border-amber-900 dark:bg-slate-900"
            />
            <input
              type="text"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="Owner phone / WhatsApp"
              className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm dark:border-amber-900 dark:bg-slate-900"
            />
            <input
              type="text"
              value={acquisitionSource}
              onChange={(e) => setAcquisitionSource(e.target.value)}
              placeholder="Acquisition source (e.g. Direct Walk-in)"
              className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm dark:border-amber-900 dark:bg-slate-900"
            />
            <input
              type="number"
              value={minAcceptableInr}
              onChange={(e) => setMinAcceptableInr(e.target.value)}
              placeholder="Min acceptable floor price (₹)"
              className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm dark:border-amber-900 dark:bg-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <textarea
              rows={2}
              value={negotiationNotes}
              onChange={(e) => setNegotiationNotes(e.target.value)}
              placeholder="Negotiation terms / flexibility..."
              className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm dark:border-amber-900 dark:bg-slate-900"
            />
            <textarea
              rows={2}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Internal notes (keys, viewing instructions)..."
              className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm dark:border-amber-900 dark:bg-slate-900"
            />
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : isEdit
                ? "Save updates"
                : "Save property"}
          </button>
        </div>
      </form>
    </div>
  );
}
