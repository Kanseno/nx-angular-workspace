//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class GoogleWalletSaveLinkDto {
  /// Returns a new [GoogleWalletSaveLinkDto] instance.
  GoogleWalletSaveLinkDto({
    required this.saveUrl,
  });

  /// Opens Google Wallet to save the card
  String saveUrl;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is GoogleWalletSaveLinkDto && other.saveUrl == saveUrl;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (saveUrl.hashCode);

  @override
  String toString() => 'GoogleWalletSaveLinkDto[saveUrl=$saveUrl]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'saveUrl'] = this.saveUrl;
    return json;
  }

  /// Returns a new [GoogleWalletSaveLinkDto] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static GoogleWalletSaveLinkDto? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'saveUrl'),
            'Required key "GoogleWalletSaveLinkDto[saveUrl]" is missing from JSON.');
        assert(json[r'saveUrl'] != null,
            'Required key "GoogleWalletSaveLinkDto[saveUrl]" has a null value in JSON.');
        return true;
      }());

      return GoogleWalletSaveLinkDto(
        saveUrl: mapValueOfType<String>(json, r'saveUrl')!,
      );
    }
    return null;
  }

  static List<GoogleWalletSaveLinkDto> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GoogleWalletSaveLinkDto>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GoogleWalletSaveLinkDto.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, GoogleWalletSaveLinkDto> mapFromJson(dynamic json) {
    final map = <String, GoogleWalletSaveLinkDto>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = GoogleWalletSaveLinkDto.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of GoogleWalletSaveLinkDto-objects as value to a dart map
  static Map<String, List<GoogleWalletSaveLinkDto>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<GoogleWalletSaveLinkDto>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = GoogleWalletSaveLinkDto.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'saveUrl',
  };
}
