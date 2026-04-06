export function UserBubble({ text }: { text: string }) {
  return (
    <div className="bubble-row bubble-row--user">
      <div className="bubble bubble--user" data-testid="user-bubble">
        {text}
      </div>
    </div>
  );
}
