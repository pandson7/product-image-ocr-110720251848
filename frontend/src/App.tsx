import React, { useState } from 'react';
import './App.css';

const API_BASE_URL = 'https://3v9yytfmbf.execute-api.us-east-1.amazonaws.com/prod';

interface ProductData {
  productName?: string;
  brand?: string;
  category?: string;
  price?: string;
  dimensions?: string;
  weight?: string;
  description?: string;
  additionalDetails?: any;
}

interface ProcessingResult {
  id: string;
  status: string;
  uploadTimestamp: string;
  processedTimestamp?: string;
  extractedData?: ProductData;
  errorMessage?: string;
}

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setResult(null);
    }
  };

  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      setError(null);
      setResult(null);
    } else {
      setError('Please select a valid image file');
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const uploadImage = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError(null);

    try {
      // Get upload URL
      const uploadResponse = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to get upload URL');
      }

      const uploadData = await uploadResponse.json();
      
      // Upload file to S3
      const s3Response = await fetch(uploadData.uploadUrl, {
        method: 'PUT',
        body: selectedFile,
        headers: {
          'Content-Type': 'image/jpeg',
        },
      });

      if (!s3Response.ok) {
        throw new Error('Failed to upload image');
      }

      // Start polling for results
      setUploading(false);
      setProcessing(true);
      pollForResults(uploadData.id);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploading(false);
    }
  };

  const pollForResults = async (id: string) => {
    const maxAttempts = 30; // 30 attempts with 2-second intervals = 1 minute
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/status/${id}`);
        
        if (!response.ok) {
          throw new Error('Failed to check status');
        }

        const data: ProcessingResult = await response.json();
        
        if (data.status === 'completed' || data.status === 'failed') {
          setResult(data);
          setProcessing(false);
          return;
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000); // Poll every 2 seconds
        } else {
          setError('Processing timeout');
          setProcessing(false);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to check status');
        setProcessing(false);
      }
    };

    poll();
  };

  const resetForm = () => {
    setSelectedFile(null);
    setResult(null);
    setError(null);
    setUploading(false);
    setProcessing(false);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Product Image OCR System</h1>
        <p>Upload product images to automatically extract specifications</p>
      </header>

      <main className="main-content">
        {!result && (
          <div className="upload-section">
            <div
              className={`drop-zone ${selectedFile ? 'has-file' : ''}`}
              onDrop={handleFileDrop}
              onDragOver={handleDragOver}
            >
              {selectedFile ? (
                <div className="file-info">
                  <p>Selected: {selectedFile.name}</p>
                  <img
                    src={URL.createObjectURL(selectedFile)}
                    alt="Preview"
                    className="image-preview"
                  />
                </div>
              ) : (
                <div className="drop-message">
                  <p>Drag and drop an image here, or click to select</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="file-input"
                  />
                </div>
              )}
            </div>

            {selectedFile && (
              <div className="upload-controls">
                <button
                  onClick={uploadImage}
                  disabled={uploading || processing}
                  className="upload-btn"
                >
                  {uploading ? 'Uploading...' : processing ? 'Processing...' : 'Upload Image'}
                </button>
                <button onClick={resetForm} className="reset-btn">
                  Reset
                </button>
              </div>
            )}

            {(uploading || processing) && (
              <div className="status-indicator">
                <div className="spinner"></div>
                <p>
                  {uploading ? 'Uploading image...' : 'Processing with AI...'}
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="error-message">
            <p>Error: {error}</p>
            <button onClick={resetForm} className="retry-btn">
              Try Again
            </button>
          </div>
        )}

        {result && (
          <div className="results-section">
            <h2>Extraction Results</h2>
            
            {result.status === 'completed' && result.extractedData ? (
              <div className="product-data">
                <div className="data-grid">
                  {result.extractedData.productName && (
                    <div className="data-item">
                      <label>Product Name:</label>
                      <span>{result.extractedData.productName}</span>
                    </div>
                  )}
                  {result.extractedData.brand && (
                    <div className="data-item">
                      <label>Brand:</label>
                      <span>{result.extractedData.brand}</span>
                    </div>
                  )}
                  {result.extractedData.category && (
                    <div className="data-item">
                      <label>Category:</label>
                      <span>{result.extractedData.category}</span>
                    </div>
                  )}
                  {result.extractedData.price && (
                    <div className="data-item">
                      <label>Price:</label>
                      <span>{result.extractedData.price}</span>
                    </div>
                  )}
                  {result.extractedData.dimensions && (
                    <div className="data-item">
                      <label>Dimensions:</label>
                      <span>{result.extractedData.dimensions}</span>
                    </div>
                  )}
                  {result.extractedData.weight && (
                    <div className="data-item">
                      <label>Weight:</label>
                      <span>{result.extractedData.weight}</span>
                    </div>
                  )}
                  {result.extractedData.description && (
                    <div className="data-item description">
                      <label>Description:</label>
                      <span>{result.extractedData.description}</span>
                    </div>
                  )}
                </div>
                
                <div className="metadata">
                  <p>Processed: {new Date(result.processedTimestamp!).toLocaleString()}</p>
                </div>
              </div>
            ) : result.status === 'failed' ? (
              <div className="error-result">
                <p>Processing failed: {result.errorMessage}</p>
              </div>
            ) : (
              <div className="processing-result">
                <p>Status: {result.status}</p>
              </div>
            )}

            <button onClick={resetForm} className="new-upload-btn">
              Upload Another Image
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
