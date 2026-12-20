export default function PostSkeleton() {
  return (
    <div className="card post post--skeleton" aria-hidden="true">
      <div className="post__head">
        <span className="sk sk--circle" />
        <div style={{ flex: 1 }}>
          <span className="sk sk--line" style={{ width: '45%' }} />
          <span className="sk sk--line" style={{ width: '30%' }} />
        </div>
      </div>
      <span className="sk sk--line" style={{ width: '90%' }} />
      <span className="sk sk--line" style={{ width: '70%' }} />
    </div>
  );
}
