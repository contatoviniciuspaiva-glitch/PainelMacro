import os
import glob
import shutil

def strip_non_ascii(filename):
    print(f"Sanitizing {filename}...")
    try:
        # Read as UTF-8
        with open(filename, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Replace common accents with ascii equivalents (basic mapping)
        replacements = {
            'á': 'a', 'à': 'a', 'ã': 'a', 'â': 'a',
            'é': 'e', 'ê': 'e',
            'í': 'i',
            'ó': 'o', 'õ': 'o', 'ô': 'o',
            'ú': 'u',
            'ç': 'c',
            'Á': 'A', 'À': 'A', 'Ã': 'A', 'Â': 'A',
            'É': 'E', 'Ê': 'E',
            'Í': 'I',
            'Ó': 'O', 'Õ': 'O', 'Ô': 'O',
            'Ú': 'U',
            'Ç': 'C',
            'º': '.', 'ª': '.',
        }
        for char, repl in replacements.items():
            content = content.replace(char, repl)
            
        # Strip remaining non-ascii
        clean_content = content.encode('ascii', 'ignore').decode('ascii')
        
        if content != clean_content:
            print(f"  Removed {len(content) - len(clean_content)} non-ascii chars (and replaced accents).")
            # Backup
            shutil.copy(filename, filename + ".bak")
            # Write back
            with open(filename, 'w', encoding='utf-8') as f:
                f.write(clean_content)
        else:
            print("  Files identical (clean already).")
            
    except Exception as e:
        print(f"Error processing {filename}: {e}")

files = glob.glob("*.py")
for f in files:
    if f.startswith("test_"): continue
    if f == "strip_non_ascii.py": continue
    if f == "find_non_ascii.py": continue
    if f == "scan_specific.py": continue
    strip_non_ascii(f)
