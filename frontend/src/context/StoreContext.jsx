import { createContext, useContext, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { SEED_PRODUCTS } from '../data/seedProducts';
import { SEED_BLOG_POSTS } from '../data/seedBlog';
import { DEFAULT_SETTINGS } from '../data/defaultSettings';
import { generateOrderNumber } from '../utils/format';

const StoreContext = createContext(null);

const KEYS = {
  products: 'bkc_products_v2',
  settings: 'bkc_settings_v2',
  orders: 'bkc_orders_v1',
  blog: 'bkc_blog_v1',
  messages: 'bkc_messages_v1',
  newsletter: 'bkc_newsletter_v1',
};

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(() => readLS(KEYS.products, SEED_PRODUCTS));
  const [settings, setSettings] = useState(() => readLS(KEYS.settings, DEFAULT_SETTINGS));
  const [orders, setOrders] = useState(() => readLS(KEYS.orders, []));
  const [blogPosts, setBlogPosts] = useState(() => readLS(KEYS.blog, SEED_BLOG_POSTS));
  const [messages, setMessages] = useState(() => readLS(KEYS.messages, []));
  const [subscribers, setSubscribers] = useState(() => readLS(KEYS.newsletter, []));
  const [synced, setSynced] = useState(false);

  // Sync public storefront data from Firestore when configured
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setSynced(true);
      return;
    }

    async function loadFromFirestore() {
      try {
        const [prodSnap, settingsSnap, blogSnap] = await Promise.all([
          getDocs(collection(db, 'products')),
          getDoc(doc(db, 'settings', 'storefront')),
          getDocs(collection(db, 'blogPosts')),
        ]);

        if (!prodSnap.empty) {
          setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
        if (settingsSnap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...settingsSnap.data() });
        }
        if (!blogSnap.empty) {
          setBlogPosts(blogSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch (err) {
        console.warn('Using local catalog fallback (Firestore unavailable):', err.message);
      } finally {
        setSynced(true);
      }
    }

    loadFromFirestore();
  }, []);

  // Persist locally so demo & offline mode work seamlessly
  useEffect(() => {
    localStorage.setItem(KEYS.products, JSON.stringify(products));
  }, [products]);
  useEffect(() => {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  }, [settings]);
  useEffect(() => {
    localStorage.setItem(KEYS.orders, JSON.stringify(orders));
  }, [orders]);
  useEffect(() => {
    localStorage.setItem(KEYS.blog, JSON.stringify(blogPosts));
  }, [blogPosts]);
  useEffect(() => {
    localStorage.setItem(KEYS.messages, JSON.stringify(messages));
  }, [messages]);
  useEffect(() => {
    localStorage.setItem(KEYS.newsletter, JSON.stringify(subscribers));
  }, [subscribers]);

  // --- Admin: Products CRUD ---
  async function saveProduct(product) {
    const id = product.id || `BKC-PR-${Date.now().toString().slice(-4)}`;
    const record = { ...product, id, updatedAt: new Date().toISOString() };
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === id);
      return exists ? prev.map((p) => (p.id === id ? record : p)) : [record, ...prev];
    });
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'products', id), record, { merge: true });
    }
    return record;
  }

  async function deleteProduct(id) {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'products', id));
    }
  }

  // --- Admin: Settings CMS ---
  async function saveSettings(nextSettings) {
    const updated = { ...settings, ...nextSettings, updatedAt: new Date().toISOString() };
    setSettings(updated);
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'settings', 'storefront'), updated, { merge: true });
    }
    return updated;
  }

  // --- Orders (Checkout & Manual MoMo Verification) ---
  async function createOrder(orderData) {
    const orderNumber = generateOrderNumber();
    const record = {
      ...orderData,
      orderNumber,
      status: 'Pending',
      paymentStatus:
        orderData.paymentMethod === 'Card on Pickup'
          ? 'Awaiting Payment'
          : 'Pending Verification',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    let savedId = orderNumber;
    if (isFirebaseConfigured && db) {
      const firestoreOrder = {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'orders'), firestoreOrder);
      savedId = ref.id;
    }

    const fullOrder = { id: savedId, ...record };
    setOrders((prev) => [fullOrder, ...prev]);
    return fullOrder;
  }

  async function updateOrder(orderId, updates) {
    const nextUpdates = { ...updates, updatedAt: new Date().toISOString() };
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId || o.orderNumber === orderId ? { ...o, ...nextUpdates } : o
      )
    );
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'orders', orderId), nextUpdates);
    }
  }

  function findOrderByNumber(orderNumber, contact = '') {
    const code = String(orderNumber || '').trim().toUpperCase();
    const found = orders.find((o) => o.orderNumber.toUpperCase() === code);
    if (!found) return null;
    if (contact) {
      const c = contact.trim().toLowerCase();
      const digits = c.replace(/\D/g, '');
      const email = (found.customer?.email || '').toLowerCase();
      const phoneDigits = (found.customer?.phone || '').replace(/\D/g, '');
      if (c !== email && (!digits || !phoneDigits.includes(digits))) {
        return { error: 'Phone number or email does not match this order.' };
      }
    }
    return found;
  }

  // --- Blog CMS ---
  async function saveBlogPost(post) {
    const id = post.id || `blog-${Date.now()}`;
    const slug =
      post.slug ||
      post.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const record = { ...post, id, slug, updatedAt: new Date().toISOString() };
    setBlogPosts((prev) => {
      const exists = prev.some((b) => b.id === id);
      return exists ? prev.map((b) => (b.id === id ? record : b)) : [record, ...prev];
    });
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'blogPosts', id), record, { merge: true });
    }
    return record;
  }

  async function deleteBlogPost(id) {
    setBlogPosts((prev) => prev.filter((b) => b.id !== id));
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'blogPosts', id));
    }
  }

  // --- Contact Messages ---
  async function submitMessage(msg) {
    const record = {
      id: `msg-${Date.now()}`,
      ...msg,
      status: 'Unread',
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [record, ...prev]);
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'messages'), {
        name: record.name,
        email: record.email,
        phone: record.phone || '',
        subject: record.subject || 'Inquiry',
        message: record.message,
        status: 'Unread',
        createdAt: serverTimestamp(),
      });
    }
    return record;
  }

  async function markMessageRead(id) {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: m.status === 'Read' ? 'Unread' : 'Read' } : m)));
  }

  async function deleteMessage(id) {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'messages', id)).catch(() => {});
    }
  }

  async function deleteSubscriber(email) {
    setSubscribers((prev) => prev.filter((s) => s.email !== email));
  }

  // --- Newsletter ---
  async function subscribeNewsletter(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return;
    if (!subscribers.some((s) => s.email === clean)) {
      const record = { email: clean, createdAt: new Date().toISOString() };
      setSubscribers((prev) => [record, ...prev]);
      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'newsletter'), {
          email: clean,
          createdAt: serverTimestamp(),
        });
      }
    }
  }

  // Admin fetch of orders & messages from Firestore
  async function refreshAdminCollections() {
    if (!isFirebaseConfigured || !db) return;
    try {
      const [ordSnap, msgSnap] = await Promise.all([
        getDocs(collection(db, 'orders')),
        getDocs(collection(db, 'messages')),
      ]);
      setOrders(ordSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setMessages(msgSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.warn('Admin collection refresh warning:', err.message);
    }
  }

  return (
    <StoreContext.Provider
      value={{
        products,
        settings,
        orders,
        blogPosts,
        messages,
        subscribers,
        synced,
        saveProduct,
        deleteProduct,
        saveSettings,
        createOrder,
        updateOrder,
        findOrderByNumber,
        saveBlogPost,
        deleteBlogPost,
        submitMessage,
        markMessageRead,
        deleteMessage,
        subscribeNewsletter,
        deleteSubscriber,
        refreshAdminCollections,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
