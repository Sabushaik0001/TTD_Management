export function GovernmentFooter() {
  return (
    <footer className="bg-[#003366] dark:bg-[#001233] text-white mt-auto">
      <div className="h-1 bg-[#C5A100] w-full" />
      <div className="max-w-7xl mx-auto px-4 py-5 text-center">
        <p className="text-sm text-gray-300 leading-relaxed">
          This is an official portal of Tirumala Tirupati Devasthanams (TTD), Government of Andhra Pradesh.
          All darshan bookings are subject to official policies and availability.
        </p>
        <p className="text-xs text-gray-400 mt-2">
          © {new Date().getFullYear()} Tirumala Tirupati Devasthanams · Government of Andhra Pradesh · All Rights Reserved
        </p>
      </div>
    </footer>
  );
}
