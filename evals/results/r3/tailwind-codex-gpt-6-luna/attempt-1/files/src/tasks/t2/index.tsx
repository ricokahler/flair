function Button({ testId }: { testId: string }) {
  return <button className="themed-button" data-testid={testId}>Continue</button>;
}

export default function ThemeSubtree() {
  return <div>
    <Button testId="btn-default" />
    <section className="sale-theme" data-testid="sale">
      <Button testId="btn-sale" />
      <div className="dark-panel">
        <Button testId="btn-nested" />
      </div>
    </section>
    <Button testId="btn-after" />
  </div>;
}
