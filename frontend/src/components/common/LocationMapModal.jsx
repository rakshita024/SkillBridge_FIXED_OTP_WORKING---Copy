import React from 'react';
import { X, MapPin, Navigation, Compass, ExternalLink, Building2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const LocationMapModal = ({ isOpen, onClose, location, companyName, lat, lng, address }) => {
  const { t } = useLanguage();

  if (!isOpen) return null;

  const mapLat = lat || 15.3647;
  const mapLng = lng || 75.124;
  const displayAddress = address || location || 'Vidyanagar, Hubballi, Karnataka';
  const displayCompany = companyName || 'SkillBridge Employer';

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${mapLat},${mapLng}`;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${mapLng - 0.015}%2C${mapLat - 0.015}%2C${mapLng + 0.015}%2C${mapLat + 0.015}&layer=mapnik&marker=${mapLat}%2C${mapLng}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0EA5E9] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-lg text-white leading-snug">{displayCompany}</h3>
              <p className="text-xs text-blue-100 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{displayAddress}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content / Map Frame */}
        <div className="p-4 space-y-4">
          
          {/* Map Preview Container */}
          <div className="relative w-full h-72 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
            <iframe
              title="Location Map"
              width="100%"
              height="100%"
              frameBorder="0"
              scrolling="no"
              marginHeight="0"
              marginWidth="0"
              src={osmEmbedUrl}
              className="w-full h-full"
            ></iframe>
            
            {/* Custom Location Overlay Banner */}
            <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-md p-3 rounded-xl shadow-lg border border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-[#1D4ED8] flex items-center justify-center font-bold text-xs shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">{t('employer_location', 'Employer Location')}</div>
                  <div className="text-[11px] text-slate-500 font-mono-num">{mapLat.toFixed(4)}° N, {mapLng.toFixed(4)}° E</div>
                </div>
              </div>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#1D4ED8] hover:bg-blue-800 text-white font-heading font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{t('get_directions', 'Get Directions')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Surrounding Area Information */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1.5">
            <h4 className="font-heading font-bold text-slate-800 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#1D4ED8]" />
              <span>{t('surrounding_area', 'Surrounding Area Preview')}</span>
            </h4>
            <p className="text-slate-600 leading-relaxed">
              This work location is located in <strong>{displayAddress}</strong>. Job seekers can view nearby bus routes, landmarks, and transportation options directly via Google Maps navigation.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">SkillBridge Interactive Location Map</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
