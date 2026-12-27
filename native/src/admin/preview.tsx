// The live preview beside the settings: the real panel on a sample site.

import { useEffect, useMemo, useRef, useState } from "react";
import { useHub } from "./hub.ts";
import { previewPage, type PreviewMessage } from "./preview-page.ts";
import { lang, T } from "./words.ts";

const DEVICES = { desktop: [820, 900, 0], phone: [375, 740, 14] } as const;

export function Preview({ show, branch }: { show: boolean; branch: string | null }) {
	const { config, css } = useHub().answer;
	const [device, setDevice] = useState<keyof typeof DEVICES>("phone");
	const [ready, setReady] = useState(false);
	const [room, setRoom] = useState({ width: 0, height: 0 });
	const frame = useRef<HTMLIFrameElement>(null);
	const wrap = useRef<HTMLDivElement>(null);
	const page = useMemo(() => previewPage(lang, T("Live preview")), []);

	useEffect(() => {
		const hear = (event: MessageEvent) => {
			if (event.source === frame.current?.contentWindow && (event.data as { type?: unknown } | null)?.type === "rpch-ready") setReady(true);
		};
		window.addEventListener("message", hear);
		const watch = new ResizeObserver(([entry]) => entry && setRoom({ width: entry.contentRect.width, height: entry.contentRect.height }));
		if (wrap.current) watch.observe(wrap.current);
		return () => {
			window.removeEventListener("message", hear);
			watch.disconnect();
		};
	}, []);

	useEffect(() => {
		if (!ready) return;
		const message: PreviewMessage = { type: "rpch", config, css, show, branch, view: "main", form: T("Your form opens here.") };
		// The frame has no origin of its own to name; all it is sent is this draft.
		frame.current?.contentWindow?.postMessage(message, "*");
	}, [ready, config, css, show, branch]);

	const [width, height, edge] = DEVICES[device];
	const scale = Math.max(0.1, Math.min(1, (room.width - edge) / width, (room.height - edge) / height));
	const one = (id: keyof typeof DEVICES, name: string) => <button type="button" aria-pressed={device === id} onClick={() => setDevice(id)}>{name}</button>;
	return (
		<aside className="rpch-aside" aria-label={T("Live preview")}>
			<div className="rpch-stick">
				<div className="rpch-asidetop">
					<h3>{T("Live preview")}</h3>
					<div className="rpch-seg" role="group" aria-label={T("Device")}>{one("desktop", T("Computer"))}{one("phone", T("Phone"))}</div>
				</div>
				<div className="rpch-room" ref={wrap}>
					<div className={`rpch-device rpch-${device}`} style={{ width: width * scale + edge, height: height * scale + edge }}>
						<iframe ref={frame} title={T("Live preview")} sandbox="allow-scripts" srcDoc={page} style={{ width, height, transform: `scale(${scale})` }} />
					</div>
				</div>
			</div>
		</aside>
	);
}
