type AddCardButtonProps = {
  accessibleLabel: string;
  onClick: () => void;
};

export default function AddCardButton({
  accessibleLabel,
  onClick,
}: AddCardButtonProps) {
  return (
    <button
      className="add-card-button"
      type="button"
      onClick={onClick}
      aria-label={accessibleLabel}
    >
      <span aria-hidden="true">+</span> add new
    </button>
  );
}