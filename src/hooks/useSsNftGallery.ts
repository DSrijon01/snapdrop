import { useMemo } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Program, Idl } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { SsNftGallery } from "../utils/types/ss_nft_gallery";
import IDL from "../utils/idl/ss_nft_gallery.json";
import { createConfirmedProvider } from "@/utils/solanaRetry";

export const SS_NFT_GALLERY_PROGRAM_ID = new PublicKey("DTwegYcmbFfU8xwSigwZ14e9zrGHfErjENrXCSpLJxso");

const READ_ONLY_WALLET = {
    publicKey: PublicKey.default,
    signTransaction: async <T,>(tx: T): Promise<T> => tx,
    signAllTransactions: async <T,>(txs: T[]): Promise<T[]> => txs,
};

export function useSsNftGallery() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const walletKeyStr = wallet.publicKey?.toBase58() ?? null;

    // Stable read-only Anchor Program for fetching public on-chain vault listings
    // without depending on wallet hydration or unstable useWallet() object identity.
    const readOnlyProgram = useMemo(() => {
        const provider = createConfirmedProvider(connection, READ_ONLY_WALLET);
        return new Program(IDL as Idl, provider) as unknown as Program<SsNftGallery>;
    }, [connection]);

    // Signed Anchor Program for write instructions (listNft / buyNft)
    const program = useMemo(() => {
        if (!walletKeyStr || !wallet.publicKey) return null;

        const provider = createConfirmedProvider(connection, wallet);

        return new Program(IDL as Idl, provider) as unknown as Program<SsNftGallery>;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [connection, walletKeyStr, wallet.signTransaction, wallet.signAllTransactions]);

    return { program, readOnlyProgram };
}
