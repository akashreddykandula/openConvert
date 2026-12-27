import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-page py-20 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="muted mt-2">That address does not match any page or tool.</p>
      <Link to="/tools" className="btn-primary mt-6">Browse all tools</Link>
    </div>
  );
}
