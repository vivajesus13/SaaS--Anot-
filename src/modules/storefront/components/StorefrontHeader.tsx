import { useNavigate } from "react-router-dom";
import { useStoreStatus } from "@/modules/storefront/contexts/StoreStatusContext";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import StorefrontBanner from "./header/StorefrontBanner";
import StoreIdentity from "./header/StoreIdentity";

/* ─── Types ─── */

interface StoreData {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  banner_url: string | null;
  banner_mobile_url?: string | null;
  primary_color: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  open_hour: number | null;
  close_hour: number | null;
  is_open_override: boolean | null;
  about_us: string | null;
  estimated_prep_time: number | null;
  estimated_delivery_time: number | null;
  google_maps_link: string | null;
  schedule?: unknown;
  min_order_value?: number | null;
}

interface StorefrontHeaderProps {
  store: StoreData;
  reviewStats?: { averageRating: number; totalReviews: number };
  onRatingClick?: () => void;
  onStoreInfoClick?: () => void;
}

/* ─── Main component ─── */

export default function StorefrontHeader({ store, reviewStats, onStoreInfoClick }: StorefrontHeaderProps) {
  const navigate = useNavigate();
  const { isOpen } = useStoreStatus();
  const isMobile = useIsMobile();

  const activeBannerUrl = isMobile
    ? (store.banner_mobile_url || store.banner_url)
    : store.banner_url;

  const formatHour = (hour: number | null) =>
    hour === null ? null : `${String(hour).padStart(2, '0')}:00`;

  const openHour = formatHour(store.open_hour);
  const closeHour = formatHour(store.close_hour);

  const navigateToOrders = () => {
    try {
      navigate(`/cardapio/${store.slug}/meus-pedidos`);
    } catch {
      window.location.href = `/cardapio/${store.slug}/meus-pedidos`;
    }
  };

  return (
    <div className="relative font-storefront">
      <StorefrontBanner
        bannerUrl={activeBannerUrl}
        storeName={store.name}
        onOrdersClick={navigateToOrders}
      />

      <StoreIdentity
        name={store.name}
        logoUrl={store.logo_url}
        aboutUs={store.about_us}
        address={store.address}
        googleMapsLink={store.google_maps_link}
        isOpen={isOpen}
        openHour={openHour}
        closeHour={closeHour}
        hasBanner={!!activeBannerUrl}
        onStoreInfoClick={onStoreInfoClick}
        reviewStats={reviewStats}
      />
    </div>
  );
}
