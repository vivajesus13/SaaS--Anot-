import { useState, useEffect } from "react";
import {
  fetchPendingOrdersCount,
  subscribeToPendingOrders,
  removeChannel,
} from "@/modules/orders/api";

export function usePendingOrdersCount(storeId: string | null) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!storeId) return;

    const fetch = async () => {
      const pendingCount = await fetchPendingOrdersCount(storeId);
      setCount(pendingCount);
    };

    fetch();

    const channel = subscribeToPendingOrders(storeId, () => fetch());

    return () => {
      removeChannel(channel);
    };
  }, [storeId]);

  return count;
}
