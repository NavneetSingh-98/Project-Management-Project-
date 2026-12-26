import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { getToken, loadWorkspaces } from "./api";

export default function useLiveUpdates() {
    const dispatch = useDispatch();

    useEffect(() => {
        const controller = new AbortController();
        let timer;

        const refresh = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                dispatch(loadWorkspaces()).catch(console.error);
                window.dispatchEvent(new Event("data-changed"));
            }, 300);
        };

        const connect = async () => {
            while (!controller.signal.aborted) {
                const token = getToken();
                if (token) {
                    try {
                        const res = await fetch("/api/events", {
                            headers: { Authorization: `Bearer ${token}` },
                            signal: controller.signal,
                        });
                        if (res.ok) {
                            const reader = res.body.getReader();
                            const decoder = new TextDecoder();
                            while (true) {
                                const { done, value } = await reader.read();
                                if (done) break;
                                if (decoder.decode(value).includes("changed")) refresh();
                            }
                        }
                    } catch {
                        // connection lost, try again below
                    }
                }
                await new Promise((resolve) => setTimeout(resolve, 3000));
            }
        };

        connect();
        return () => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [dispatch]);
}