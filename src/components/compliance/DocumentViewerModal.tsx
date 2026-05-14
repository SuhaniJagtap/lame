import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, Eye, Loader2, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: any;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  isOpen,
  onClose,
  document: doc,
}) => {
  const { customAuth } = useAuth();
  const sessionToken: string | undefined = customAuth?.customSession?.sessionToken;
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const fetchSignedUrl = async (download = false): Promise<string | null> => {
    if (!sessionToken) {
      toast.error('You must be signed in to access this document');
      return null;
    }
    const { data, error } = await supabase.functions.invoke('get-document-url', {
      body: { session_token: sessionToken, file_path: doc.file_path, download },
    });
    if (error || !data?.url) {
      console.error('get-document-url error:', error, data);
      throw new Error(data?.error || error?.message || 'Failed to get document URL');
    }
    return data.url as string;
  };

  useEffect(() => {
    if (!isOpen || !doc?.file_path) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const url = await fetchSignedUrl(false);
        if (!cancelled) setPreviewUrl(url);
      } catch (err: any) {
        if (!cancelled) {
          console.error('Error loading document:', err);
          toast.error(err?.message || 'Failed to load document preview');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      setPreviewUrl(null);
    };
  }, [isOpen, doc?.file_path, sessionToken]);

  const handleDownload = async () => {
    if (downloading) return;
    try {
      setDownloading(true);
      const url = await fetchSignedUrl(true);
      if (!url) return;
      const fileName =
        doc.file_name ||
        `${doc.type}_${doc.chemical}_${Date.now()}.${doc.file_path?.split('.').pop() || 'pdf'}`;

      // Fetch as blob so the browser actually downloads (cross-origin signed URLs
      // often ignore the anchor `download` attribute and open in a new tab instead).
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);

      const a = window.document.createElement('a');
      a.href = objectUrl;
      a.download = fileName;
      a.style.display = 'none';
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      toast.success(`Downloading "${fileName}"`);
    } catch (err: any) {
      console.error('Download error:', err);
      toast.error(err?.message || 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenInNewTab = () => {
    if (previewUrl) window.open(previewUrl, '_blank');
  };

  const isPDF =
    doc?.mime_type === 'application/pdf' ||
    doc?.file_name?.toLowerCase().endsWith('.pdf');

  if (!doc) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>
            {doc.type} - {doc.chemical}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-muted/50 p-4 rounded-lg">
            <h3 className="font-semibold mb-2">Document Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-muted-foreground">Type:</span> {doc.type}</div>
              <div><span className="text-muted-foreground">Chemical:</span> {doc.chemical}</div>
              <div><span className="text-muted-foreground">Vehicle:</span> {doc.vehicle || doc.vehicle_id}</div>
              <div><span className="text-muted-foreground">Expiry Date:</span> {doc.expiry || doc.expiry_date}</div>
              <div><span className="text-muted-foreground">Status:</span> {doc.status}</div>
              <div><span className="text-muted-foreground">Days Left:</span> {doc.daysLeft} days</div>
            </div>
          </div>

          <div className="bg-muted rounded-lg" style={{ height: '600px' }}>
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Loading document...</span>
              </div>
            ) : previewUrl ? (
              isPDF ? (
                <object data={previewUrl} type="application/pdf" className="w-full h-full rounded-lg">
                  <div className="flex flex-col items-center justify-center h-full">
                    <Eye className="w-16 h-16 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-2">PDF preview not supported in this browser</p>
                    <div className="space-x-2">
                      <Button onClick={handleOpenInNewTab}>
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Open in New Tab
                      </Button>
                      <Button onClick={handleDownload} disabled={downloading}>
                        {downloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                        {downloading ? 'Downloading...' : 'Download'}
                      </Button>
                    </div>
                  </div>
                </object>
              ) : (
                <iframe src={previewUrl} className="w-full h-full rounded-lg" title="Document Preview" />
              )
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Eye className="w-16 h-16 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">Unable to load document preview</p>
                  <p className="text-sm text-muted-foreground mb-4">You can still download the document</p>
                  <Button onClick={handleDownload} disabled={downloading}>
                    {downloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                    {downloading ? 'Downloading...' : 'Download'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            {previewUrl && (
              <Button variant="outline" onClick={handleOpenInNewTab}>
                <ExternalLink className="w-4 h-4 mr-2" /> Open in New Tab
              </Button>
            )}
            <Button onClick={handleDownload} disabled={downloading}>
              {downloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
              {downloading ? 'Downloading...' : 'Download'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
