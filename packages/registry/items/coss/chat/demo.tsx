import { Button } from "@reg/coss/button/button";
import { ChatDemo } from "@reg/coss/chat-demo/chat-demo";
import { DrawerTrigger } from "@reg/coss/drawer/drawer";

export default function ChatDemoPreview() {
  return (
    <ChatDemo
      renderTriggers={(select) => (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <DrawerTrigger render={<Button />} onClick={() => select("conversation")}>
            Abrir chat
          </DrawerTrigger>
          <DrawerTrigger render={<Button variant="outline" />} onClick={() => select("typing")}>
            Alguien escribe…
          </DrawerTrigger>
          <DrawerTrigger render={<Button variant="outline" />} onClick={() => select("empty")}>
            Chat vacío
          </DrawerTrigger>
        </div>
      )}
    />
  );
}
