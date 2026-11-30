import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  Bid,
  CropListing,
  CropType,
  Language,
  ListingStatus,
  MeasurementUnit,
  RewardAccount,
  TradeTransaction,
  TransactionStatus,
  UserProfile,
  UserRole,
  Wallet,
} from '../types/agri';
import { SAMPLE_CROP_LISTINGS, SAMPLE_EQUIPMENT_ITEMS } from '../data/sampleData';

async function getBearerHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to perform this operation.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export function computeRewardTier(points: number): 'Seedling' | 'Harvester' | 'Gold Grower' {
  if (points >= 700) return 'Gold Grower';
  if (points >= 300) return 'Harvester';
  return 'Seedling';
}

export async function compressImageToJpegDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid image file (JPEG, PNG, or WebP).');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image file must be smaller than 8MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image format.'));
      img.onload = () => {
        const maxWidth = 640;
        const maxHeight = 480;
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas rendering context is unavailable.'));
          return;
        }
        ctx.fillStyle = '#FAF8F3';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.72;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 95000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > 115000) {
          reject(new Error('Compressed image is still too large. Please choose a simpler photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function registerOrUpdateUserProfile(input: {
  uid: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string;
  villageDistrict?: string;
  state?: string;
  location?: string;
  preferredLanguage: Language;
}): Promise<void> {
  const userRef = doc(db, 'users', input.uid);
  const rewardRef = doc(db, 'rewards', input.uid);
  const walletRef = doc(db, 'wallets', input.uid);

  try {
    const [existingUserSnap, existingRewardSnap, existingWalletSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(rewardRef),
      getDoc(walletRef),
    ]);

    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      uid: input.uid,
      role: input.role,
      fullName: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      preferredLanguage: input.preferredLanguage,
      status: 'active',
      updatedAt: serverTimestamp(),
    };

    if (input.villageDistrict?.trim()) {
      payload.villageDistrict = input.villageDistrict.trim();
    }
    if (input.state?.trim()) {
      payload.state = input.state.trim();
    }
    if (input.location?.trim()) {
      payload.location = input.location.trim();
    }

    if (existingUserSnap.exists()) {
      const existingData = existingUserSnap.data() as UserProfile;
      payload.createdAt = existingData.createdAt ?? serverTimestamp();
      batch.set(userRef, payload);
    } else {
      payload.createdAt = serverTimestamp();
      batch.set(userRef, payload);
    }

    if (!existingRewardSnap.exists()) {
      const rewardTxId = doc(collection(db, 'rewardTransactions')).id;
      batch.set(doc(db, 'rewardTransactions', rewardTxId), {
        farmerId: input.uid,
        points: 100,
        actionType: 'welcome_bonus',
        description: 'Welcome bonus for completing AgriConnect AI registration (Demo)',
        referenceId: input.uid,
        createdAt: serverTimestamp(),
      });
      batch.set(rewardRef, {
        farmerId: input.uid,
        points: 100,
        tier: 'Seedling',
        lastTxId: rewardTxId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (!existingWalletSnap.exists()) {
      const walletTxId = doc(collection(db, 'walletTransactions')).id;
      batch.set(doc(db, 'walletTransactions', walletTxId), {
        userId: input.uid,
        type: 'demo_credit',
        amount: 25000,
        description: 'Initial buyer demonstration wallet balance (No real money)',
        referenceId: input.uid,
        isDemo: true,
        createdAt: serverTimestamp(),
      });
      batch.set(walletRef, {
        userId: input.uid,
        balance: 25000,
        currency: 'INR',
        isDemo: true,
        lastTxId: walletTxId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${input.uid}`);
  }
}

export async function switchActiveDemoRole(user: UserProfile, nextRole: 'farmer' | 'buyer'): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      role: nextRole,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }
}

export async function createCropListing(params: {
  farmerId: string;
  farmerName: string;
  cropName: string;
  cropType: CropType;
  quantity: number;
  unit: MeasurementUnit;
  expectedPrice: number;
  location: string;
  description: string;
  imageUrl: string;
  status: 'available' | 'inactive';
  currentRewardAccount: RewardAccount | null;
}): Promise<string> {
  const headers = await getBearerHeaders();
  const valRes = await fetch('/api/validate/listing', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      cropName: params.cropName,
      cropType: params.cropType,
      quantity: params.quantity,
      unit: params.unit,
      expectedPrice: params.expectedPrice,
      location: params.location,
      description: params.description,
    }),
  });
  const valData = await valRes.json();
  if (!valRes.ok) {
    throw new Error(valData?.error || 'Listing validation failed on server.');
  }

  const listingRef = doc(collection(db, 'cropListings'));
  const listingId = listingRef.id;

  try {
    const batch = writeBatch(db);
    batch.set(listingRef, {
      farmerId: params.farmerId,
      farmerName: params.farmerName,
      cropName: valData.normalized.cropName,
      cropType: valData.normalized.cropType,
      quantity: valData.normalized.quantity,
      unit: valData.normalized.unit,
      expectedPrice: valData.normalized.expectedPrice,
      location: valData.normalized.location,
      description: valData.normalized.description,
      imageUrl: params.imageUrl,
      status: params.status,
      highestBid: 0,
      bidCount: 0,
      isSample: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.currentRewardAccount) {
      const rewardTxRef = doc(collection(db, 'rewardTransactions'));
      const newPoints = params.currentRewardAccount.points + 50;
      batch.set(rewardTxRef, {
        farmerId: params.farmerId,
        points: 50,
        actionType: 'listing_bonus',
        description: `Published crop listing: ${valData.normalized.cropName}`,
        referenceId: listingId,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'rewards', params.farmerId), {
        points: newPoints,
        tier: computeRewardTier(newPoints),
        lastTxId: rewardTxRef.id,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return listingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cropListings/${listingId}`);
  }
}

export async function updateCropListing(
  listingId: string,
  updates: {
    cropName: string;
    cropType: CropType;
    quantity: number;
    unit: MeasurementUnit;
    expectedPrice: number;
    location: string;
    description: string;
    imageUrl: string;
    status: ListingStatus;
  },
): Promise<void> {
  const headers = await getBearerHeaders();
  const valRes = await fetch('/api/validate/listing', {
    method: 'POST',
    headers,
    body: JSON.stringify(updates),
  });
  const valData = await valRes.json();
  if (!valRes.ok) {
    throw new Error(valData?.error || 'Listing update validation failed.');
  }

  try {
    await updateDoc(doc(db, 'cropListings', listingId), {
      cropName: valData.normalized.cropName,
      cropType: valData.normalized.cropType,
      quantity: valData.normalized.quantity,
      unit: valData.normalized.unit,
      expectedPrice: valData.normalized.expectedPrice,
      location: valData.normalized.location,
      description: valData.normalized.description,
      imageUrl: updates.imageUrl,
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cropListings/${listingId}`);
  }
}

export async function deleteCropListing(listingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'cropListings', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `cropListings/${listingId}`);
  }
}

export async function submitCompetitiveBid(params: {
  listing: CropListing;
  buyerId: string;
  buyerName: string;
  buyerLocation: string;
  amount: number;
  quantity: number;
  note: string;
  isSampleBid?: boolean;
}): Promise<string> {
  const headers = await getBearerHeaders();
  const valRes = await fetch('/api/validate/bid', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      listingId: params.listing.id,
      listingStatus: params.listing.status,
      amount: params.amount,
      quantity: params.quantity,
      listingQuantity: params.listing.quantity,
      note: params.note,
    }),
  });
  const valData = await valRes.json();
  if (!valRes.ok) {
    throw new Error(valData?.error || 'Bid validation failed.');
  }

  const bidRef = doc(collection(db, 'bids'));
  const notifRef = doc(collection(db, 'notifications'));
  const normalizedAmount = valData.normalized.amount as number;

  try {
    const batch = writeBatch(db);
    batch.set(bidRef, {
      listingId: params.listing.id,
      cropName: params.listing.cropName,
      farmerId: params.listing.farmerId,
      buyerId: params.buyerId,
      buyerName: params.buyerName,
      buyerLocation: params.buyerLocation || 'Karnataka',
      amount: normalizedAmount,
      quantity: valData.normalized.quantity,
      unit: params.listing.unit,
      note: valData.normalized.note,
      status: 'pending',
      isSampleBid: Boolean(params.isSampleBid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'cropListings', params.listing.id), {
      highestBid: Math.max(params.listing.highestBid, normalizedAmount),
      bidCount: params.listing.bidCount + 1,
      status: 'bidding',
      updatedAt: serverTimestamp(),
    });

    batch.set(notifRef, {
      userId: params.listing.farmerId,
      title: 'New Competitive Bid Received',
      message: `${params.buyerName} bid ₹${normalizedAmount.toLocaleString('en-IN')}/${params.listing.unit} on ${params.listing.cropName}.`,
      type: 'bid_received',
      read: false,
      referenceId: params.listing.id,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return bidRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bids/${bidRef.id}`);
  }
}

export async function acceptBidWithConfirmation(params: {
  bid: Bid;
  listing: CropListing;
  currentFarmerId: string;
  currentRewardAccount: RewardAccount | null;
}): Promise<string> {
  const headers = await getBearerHeaders();
  const valRes = await fetch('/api/validate/accept-bid', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      listingId: params.listing.id,
      bidId: params.bid.id,
      listingFarmerId: params.listing.farmerId,
      bidStatus: params.bid.status,
      listingStatus: params.listing.status,
      amount: params.bid.amount,
      quantity: params.bid.quantity,
    }),
  });
  const valData = await valRes.json();
  if (!valRes.ok) {
    throw new Error(valData?.error || 'Could not verify bid acceptance on server.');
  }

  const txRef = doc(collection(db, 'transactions'));
  const txId = txRef.id;
  const notifRef = doc(collection(db, 'notifications'));

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bids', params.bid.id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'cropListings', params.listing.id), {
      status: 'sold',
      updatedAt: serverTimestamp(),
    });
    batch.set(txRef, {
      listingId: params.listing.id,
      bidId: params.bid.id,
      farmerId: params.listing.farmerId,
      farmerName: params.listing.farmerName,
      buyerId: params.bid.buyerId,
      buyerName: params.bid.buyerName,
      cropName: params.listing.cropName,
      quantity: params.bid.quantity,
      unit: params.bid.unit,
      agreedPrice: valData.agreedPrice,
      totalValue: valData.totalValue,
      status: 'confirmed',
      isSample: params.bid.isSampleBid || params.listing.isSample,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.currentRewardAccount && params.listing.farmerId === params.currentFarmerId) {
      const rewardTxRef = doc(collection(db, 'rewardTransactions'));
      const newPoints = params.currentRewardAccount.points + 150;
      batch.set(rewardTxRef, {
        farmerId: params.currentFarmerId,
        points: 150,
        actionType: 'sale_completed',
        description: `Completed bid acceptance for ${params.listing.cropName}`,
        referenceId: txId,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'rewards', params.currentFarmerId), {
        points: newPoints,
        tier: computeRewardTier(newPoints),
        lastTxId: rewardTxRef.id,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(notifRef, {
      userId: params.bid.buyerId,
      title: 'Bid Accepted & Trade Confirmed',
      message: `${params.listing.farmerName} accepted your bid of ₹${valData.agreedPrice.toLocaleString('en-IN')}/${params.bid.unit} for ${params.listing.cropName}.`,
      type: 'bid_accepted',
      read: false,
      referenceId: txId,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `transactions/${txId}`);
  }
}

export async function rejectBid(bid: Bid): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bids', bid.id), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      userId: bid.buyerId,
      title: 'Bid Declined',
      message: `Your bid of ₹${bid.amount.toLocaleString('en-IN')}/${bid.unit} for ${bid.cropName} was declined.`,
      type: 'bid_rejected',
      read: false,
      referenceId: bid.listingId,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bids/${bid.id}`);
  }
}

export async function advanceTransactionStatus(
  tx: TradeTransaction,
  nextStatus: TransactionStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'transactions', tx.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `transactions/${tx.id}`);
  }
}

export async function creditDemoWallet(wallet: Wallet, amount: number, note: string): Promise<void> {
  const headers = await getBearerHeaders();
  const valRes = await fetch('/api/validate/wallet-credit', {
    method: 'POST',
    headers,
    body: JSON.stringify({ amount }),
  });
  const valData = await valRes.json();
  if (!valRes.ok) {
    throw new Error(valData?.error || 'Demo wallet credit validation failed.');
  }

  const credited = valData.creditedAmount as number;
  const walletTxRef = doc(collection(db, 'walletTransactions'));

  try {
    const batch = writeBatch(db);
    batch.set(walletTxRef, {
      userId: wallet.userId,
      type: 'demo_credit',
      amount: credited,
      description: note || 'Demo wallet refill (Simulated — No real money)',
      referenceId: `demo_${Date.now()}`,
      isDemo: true,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'wallets', wallet.userId), {
      balance: wallet.balance + credited,
      lastTxId: walletTxRef.id,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `wallets/${wallet.userId}`);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function adminToggleUserStatus(userId: string, nextStatus: 'active' | 'suspended'): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function adminUpdateListingStatus(listingId: string, nextStatus: ListingStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'cropListings', listingId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cropListings/${listingId}`);
  }
}

export async function seedSampleMarketplaceData(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of SAMPLE_CROP_LISTINGS) {
      const ref = doc(db, 'cropListings', item.id);
      batch.set(ref, {
        farmerId: item.farmerId,
        farmerName: item.farmerName,
        cropName: item.cropName,
        cropType: item.cropType,
        quantity: item.quantity,
        unit: item.unit,
        expectedPrice: item.expectedPrice,
        location: item.location,
        description: item.description,
        imageUrl: item.imageUrl,
        status: item.status,
        highestBid: item.highestBid,
        bidCount: item.bidCount,
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const eq of SAMPLE_EQUIPMENT_ITEMS) {
      const ref = doc(db, 'equipment', eq.id);
      batch.set(ref, {
        name: eq.name,
        category: eq.category,
        description: eq.description,
        samplePrice: eq.samplePrice,
        sellerName: eq.sellerName,
        sellerLocation: eq.sellerLocation,
        imageUrl: eq.imageUrl,
        isActive: true,
        isSample: true,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'cropListings/seed');
  }
}

export async function askGeminiAssistant(params: {
  message: string;
  history: { role: 'user' | 'model'; text: string }[];
  language: Language;
  contextSummary: string;
}): Promise<string> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'AI Assistant request failed.');
  }
  return String(data.reply);
}
